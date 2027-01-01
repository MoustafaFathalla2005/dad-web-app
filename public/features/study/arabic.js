import {studyIndex,excerpts} from './search.js'
import {plain,sourceQuiz} from './curriculum.js'
import {bank,microphone,suggestTerms,correctTerm} from './coach.js'
import {speakButton} from './reading.js'

const extra=[
 ['نائب الفاعل','عندما نحذف الفاعل ونبني الفعل للمجهول، ينوب عنه اسم مرفوع.','فُتِحَ البابُ. البابُ نائب فاعل.'],
 ['اسم الفاعل','يدل على من قام بالفعل. صُغه من الثلاثي على وزن فاعل.','كَتَبَ، فهو كاتِب.'],
 ['اسم المفعول','يدل على ما وقع عليه الفعل. وزنه من الثلاثي مفعول.','كَتَبَ رسالةً، فالرسالة مكتوبة.'],
 ['المفعول المطلق','مصدر منصوب يؤكد الفعل أو يبيّن نوعه أو عدده.','قفزتُ قفزتينِ. هنا عرفنا عدد القفزات.'],
 ['المفعول لأجله','مصدر منصوب يبيّن سبب الفعل. اسأل لماذا؟','ذاكرتُ رغبةً في النجاح.'],
 ['المفعول فيه','ظرف منصوب يبيّن زمان الفعل أو مكانه.','سافرتُ صباحًا. متى سافرت؟ صباحًا.'],
 ['الحال','وصف منصوب يبيّن هيئة صاحبه وقت الفعل. اسأل كيف؟','رجعَ الطفلُ مبتسمًا. كيف رجع؟ مبتسمًا.'],
 ['النعت','يصف اسمًا قبله ويتبعه في الإعراب.','قرأتُ كتابًا مفيدًا. مفيدًا نعت منصوب مثل كتابًا.'],
 ['التمييز','اسم نكرة يوضح معنى مبهمًا قبله.','اشتريتُ عشرين كتابًا. كتابًا يوضح المعدود.'],
 ['المضاف إليه','هو الاسم الثاني في تركيب الإضافة ويكون مجرورًا.','بابُ المدرسةِ. المدرسةِ مضاف إليه مجرور.'],
 ['البدل','تابع مقصود بالحكم ويمكن في بدل الكل إحلاله محل المتبوع.','حضرَ صديقُك خالدٌ. يصح أن تقول حضرَ خالدٌ.'],
 ['التوكيد المعنوي','يقوّي المعنى بألفاظ مثل نفس وعين وكل، مع ضمير يعود على المؤكَّد.','حضر الطلابُ كلُّهم.'],
 ['العطف','يربط حرف العطف بين المعطوف وما قبله، ويتبع المعطوف ما قبله في الإعراب.','حضرَ عليٌّ وسعيدٌ. سعيدٌ معطوف مرفوع.'],
 ['كان وأخواتها','تدخل على الجملة الاسمية فترفع الاسم وتنصب الخبر.','كان الجوُّ جميلًا. الجوُّ اسم كان وجميلًا خبرها.'],
 ['إن وأخواتها','تنصب الاسم وترفع الخبر.','إنَّ العلمَ نورٌ. العلمَ اسم إنَّ ونورٌ خبرها.'],
 ['الأفعال الخمسة','كل مضارع اتصلت به ألف الاثنين أو واو الجماعة أو ياء المخاطبة. ترفع بثبوت النون وتنصب وتجزم بحذفها.','هم يكتبونَ. لن يكتبوا. لم يكتبوا.'],
 ['جمع المذكر السالم','يرفع بالواو وينصب ويجر بالياء.','وصل المعلمونَ. شكرتُ المعلمينَ.'],
 ['جمع المؤنث السالم','يرفع بالضمة وينصب ويجر بالكسرة.','كرّمتُ الطالباتِ. لاحظ الكسرة في حال النصب.'],
 ['جمع التكسير','تتغير فيه صورة المفرد عند الجمع.','كتاب وجمعه كُتُب، وقلم وجمعه أقلام.'],
 ['فعل الأمر','يطلب وقوع فعل في المستقبل، وهو مبني.','اكتبْ اسمك. اكتبْ فعل أمر مبني على السكون.'],
 ['همزة الوصل','تُنطق عند الابتداء وتسقط في النطق عند وصلها بما قبلها.','اكتبْ، ثم قل واكتبْ. لا تنطق همزة بعد الواو.'],
 ['همزة القطع','تُنطق في الابتداء والوصل. جرّب إضافة الواو.','أحمد، وأحمد. ما زلت تسمع الهمزة.'],
 ['التاء المربوطة','تُنطق هاء عند الوقف وتاء عند الوصل بالحركة.','مدرسة، وهذه مدرسةٌ جميلةٌ.'],
 ['التاء المفتوحة','تبقى تاء عند الوقف والوصل.','بيت، وهذا بيتٌ واسعٌ.'],
 ['الطباق','يجمع بين الكلمة وضدها لتوضيح المعنى.','يتعاقب الليل والنهار. التضاد بين الليل والنهار.'],
 ['الكناية','تعبير تقصد به معنى ملازمًا لمعناه الظاهر، مع إمكان إرادة المعنى الظاهر.','فلان كثير الرماد. كناية عن الكرم لكثرة الطبخ للضيوف قديمًا.'],
 ['السجع','اتفاق أواخر الجمل في النثر في الحرف الأخير.','الصِّدقُ منجاة، والكذبُ مهلكة.'],
 ['أسلوب الاستفهام','نستخدم أداة تناسب المطلوب. أين للمكان ومتى للزمان وكيف للحال.','أين المكتبة؟ متى تفتح؟'],
 ['أسلوب النهي','نطلب ترك الفعل باستخدام لا الناهية وفعل مضارع مجزوم.','لا تُهملْ واجبك.'],
 ['كتابة فقرة','ابدأ بفكرة واحدة، واشرحها بمثال، ثم اختم بنتيجة.','القراءة توسّع خيالي. أزور في القصص بلادًا بعيدة. لذلك أقرأ كل يوم.']
]
export const topics=[...bank.slice(0,11),...extra]
const glossary=[
 ['شجاع','جريء','جبان'],['سخي','كريم','بخيل'],['سريع','عاجل','بطيء'],['ذكي','فطن','غبي'],['مسرور','سعيد','حزين'],['قوي','متين','ضعيف'],['قريب','دانٍ','بعيد'],['جميل','حسن','قبيح'],['قديم','عتيق','جديد'],['واسع','فسيح','ضيق'],['صعب','عسير','سهل'],['واضح','جليّ','غامض'],['مرتفع','عالٍ','منخفض'],['نشط','نشيط','كسول'],['صادق','صَدوق','كاذب'],['ظلام','عتمة','نور'],['راحة','استراحة','تعب'],['هدوء','سكون','ضجيج'],['فرح','سرور','حزن'],['نجاح','فلاح','إخفاق'],['سلام','سِلْم','حرب'],['علم','معرفة','جهل'],['اجتهاد','مثابرة','إهمال'],['أمل','رجاء','يأس'],['شجاعة','جرأة','جبن'],['كرم','سخاء','بخل'],['بداية','بدء','نهاية'],['حب','مودة','كراهية'],['يحب','يهوى','يكره'],['يبدأ','يشرع','ينتهي'],['يصعد','يرتقي','يهبط'],['يجمع','يضم','يفرّق']
]
const norm=s=>plain(s).replace(/ة/g,'ه').replace(/\s+/g,' ')
const aliases={'كان وأخواتها':['كان واخواتها'],'إن وأخواتها':['ان واخواتها'],'النعت':['الصفة'],'المفعول فيه':['ظرف الزمان','ظرف المكان']}
const indexedTopics=topics.map(row=>{
  const words=[row[0],...(row[0].startsWith('ال')?[row[0].slice(2)]:[]),...(aliases[row[0]]||[])].map(norm)
 return {row,words}
})
const titleCache=new WeakMap()
function matchesTitle(lesson,question){
 if(!lesson.text||!lesson.title)return false
 let key=titleCache.get(lesson)
 if(key?.title!==lesson.title){
  key={title:lesson.title,value:norm(lesson.title)}
  titleCache.set(lesson,key)
 }
 return key.value.length>=3&&question.includes(' '+key.value+' ')
}
export function lookup(q,last,lessons=[],search){
 const t=norm(q).replace(/^طب (يعني|ايه)/,'$1'),s=' '+t+' '
 if(/^(شكرا|شكرا جدا|تسلم|تمام)$/.test(t))return {topic:last,text:'العفو! لو تحب نكمّل، اسألني عن مثال أو قول اختبرني.'}
 const word=t.match(/(?:مرادف|معني|معنى|مضاد|عكس|ضد|يعني ايه) (?:كلمه )?([^ ]+)$/)
 if(word){
  const entry=glossary.find(row=>row.slice(0,2).some(x=>norm(x)===word[1]||'ال'+norm(x)===word[1]))
  if(entry){
   const [a,b,c]=entry
   return {text:'في المعنى الشائع، '+a+' و'+b+' متقاربان في المعنى، والعكس '+c+'. وقد يختلف المعنى حسب الجملة.'}
  }
 }
 if(/^(اهلا|مرحبا|السلام عليكم|ازيك|هاي|صباح الخير)$/.test(t))return {text:'أهلًا بيك! تحب نبدأ بشرح قاعدة ولا نقارن بين كلمتين؟'}
 if(last&&last[4]&&norm(last[4])===t)return {topic:last,text:'بالضبط! '+last[5]}
 if(last&&/^(طب |طيب |ممكن )?(هات مثال|اديني مثال|مثال|وضح|بسط|مش فاهم|اشرح تاني|سؤال|اختبرني|الاجابه|ليه)$/.test(t)){
  const [,rule,example,quiz,,why]=last
  return {topic:last,text:/اختبرني|سؤال/.test(t)?quiz||'اشرح بأسلوبك معنى '+last[0]+'، ثم قل «الإجابة» لمقارنة شرحك بالقاعدة.':/الاجابه|ليه/.test(t)?why||rule+' '+example:example+' '+(why||rule)}
 }
 const hits=indexedTopics.map(({row,words})=>{
  const match=words.find(x=>s.includes(' '+x+' ')||s.includes(' و'+x+' '))
  return {row,match}
 }).filter(x=>x.match).sort((a,b)=>b.match.length-a.match.length)
 const picked=hits.filter((x,i)=>!hits.slice(0,i).some(y=>y.match.includes(x.match)))
 const doc=lessons.find(l=>matchesTitle(l,s))
 if(doc&&(!picked.length||t.includes('درس')))return {source:doc.title,text:doc.text.slice(0,450)}
 if(!picked.length&&search){
  const hit=search(q,1)[0]
  if(hit?.score>=.33)return {source:hit.item.title,text:excerpts(hit.item.title,hit.item.text,q,2).join(' ').slice(0,450)}
 }
 if(!picked.length||/اعرب|اعراب|ما جمع|ما مفرد|مرادف|مضاد|اكتب لي/.test(t))return null
 const rows=picked.slice(0,2).map(x=>x.row)
 return {topic:rows[0],text:rows.map(([name,rule,example])=>name+'، '+rule+' مثال، '+example).join('\n')}
}

import {deviceTutor} from './device-tutor.js'
import {writingWorkshop} from './writing.js'
import {sourceRoom} from './source-room.js'
export function arabicTalk(modal,lessons,allowed,options={}){
 modal('محادثة عربية',`<section id="arabicRoom">
 <div role="log">أهلًا بيك! اسألني عن قاعدة، أو اكتب «درس» وبعدها عنوان الدرس.</div>
 <div class="actions"><button>ما الفرق بين الحال والنعت؟</button><button>هات مثال</button><button>اختبرني</button></div>
 <form><input required maxlength="360" placeholder="اكتب سؤالك هنا" aria-label="السؤال"><div class="actions"><button class="primary">اسأل</button><button type="button" class="coachMic">تكلّم</button><small role="status"></small></div></form>
 <div class="actions"><label><input type="checkbox" checked> اسمع الرد</label><label><input type="checkbox"> أرسل كلامي بعد التفريغ</label></div>
 <div class="actions" id="listenBack"></div>
 <details><summary>الصوت والكتابة الإبداعية</summary>
 <label>الصوت<select><option value="">تلقائي</option><option value="nutq">نُطق</option></select></label>
 <label>سرعة القراءة<select><option value="1">عادية</option><option value=".8">بطيئة</option><option value="1.15">سريعة</option></select></label>
 <p>للتجربة اكتب «اكتب جملة عن البحر». نموذج تجريبي بطيء للمسودات فقط. يحتاج ذاكرة كبيرة وقد يخطئ. راجع الإجابة مع معلّمك.</p>
 <label>اختياري للكمبيوتر فقط · اختر ملف model_q4.onnx المحمّل مسبقًا لتوفير الباقة<input type="file" accept=".onnx"></label>
 <button id="modelToggle">تحميل النموذج · نحو ٩٢٠ ميجابايت</button></details>
 <small id="modelState" aria-live="polite"></small>
 <button id="resetTalk">مسح المحادثة</button></section>`)
 const root=document.querySelector('#arabicRoom'),dialog=root.closest('dialog'),find=s=>root.querySelector(s)
 const log=find('[role=log]'),input=find('input'),player=find('#listenBack'),toggle=find('#modelToggle'),state=find('#modelState')
 const [auto,send]=root.querySelectorAll('[type=checkbox]'),[voice,rate]=root.querySelectorAll('select')
 let search
 const findLesson=(q,n)=>{
  search??=studyIndex(lessons.filter(l=>l.title&&l.text).map(l=>({title:l.title,text:l.text.slice(0,5000)})),{trigrams:false})
  return search(q,n)
 }
 let last,answer='',worker,ready=false,busy=false,timer
 function voices(){
  const value=voice.value
  voice.options.length=2
  for(const v of window.speechSynthesis?.getVoices()||[])if(v.localService&&/^ar/i.test(v.lang))voice.add(new Option(v.name,v.voiceURI))
  voice.value=value
 }
 voices()
 window.speechSynthesis?.addEventListener('voiceschanged',voices)
 root.stopSpeech=speakButton(player,()=>answer.replace(/[؛:]/gu,'. ').replace(/\*+/gu,'').replace(/مثال،/gu,'مثلًا،'),undefined,'أعد الاستماع',{conversation:true,voice:()=>voice.value,rate:()=>Number(rate.value)})
 const valid=()=>root.isConnected&&dialog.open&&allowed()
 let workshop
 let attached,turn=0,previous='',lastQuery='',passage,quiz
 const tools=document.createElement('div')
 const clearFile=sourceRoom(root,lessons,options,valid,value=>{
  if(workshop){endWriting();cancel()}
  tools.hidden=true;attached=value;passage=null;quiz=null;turn++;previous='';lastQuery='';last=null;root.stopSpeech();answer='';state.textContent=''
 })
 const useModel=document.createElement('input')
 if(options.call&&['127.0.0.1','localhost'].includes(location.hostname)){
  const label=document.createElement('label')
  useModel.type='checkbox'
  label.append(useModel,' شرح إضافي على هذا الكمبيوتر · Qwen 3 (4B) · تجريبي')
  find('form').after(label)
 }
 const quick=document.createElement('input')
 quick.type='checkbox';quick.checked=matchMedia('(max-width: 700px)').matches||navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4
 const quickLabel=document.createElement('label')
 quickLabel.append(quick,' إجابة سريعة من المكتبة عند توفرها')
 auto.closest('.actions').append(quickLabel)
 const device=deviceTutor(root,valid,active=>{
  if(active){if(worker)unload();useModel.checked=false}
  toggle.disabled=active;useModel.disabled=active
 })
 const corrections=document.createElement('div')
 corrections.className='actions';input.after(corrections)
 input.addEventListener('input',()=>corrections.replaceChildren())
 const cancel=microphone(root,text=>{
  input.value=text.slice(0,360)
  corrections.replaceChildren()
  queueMicrotask(()=>{
   if(!valid())return
   const terms=attached?[{text:passage?.text||''}]:[...topics.map(row=>({text:row[0]})),...lessons.map(l=>({text:l.title||''}))]
   if(!send.checked&&!workshop)for(const {term,word} of suggestTerms(terms,input.value).slice(0,3)){
    const choice=document.createElement('button')
    choice.type='button';choice.textContent='استبدل «'+word+'» بـ«'+term+'»'
    choice.onclick=()=>{
     input.value=correctTerm(input.value,word,term).slice(0,360)
     corrections.replaceChildren();input.focus()
    }
    corrections.append(choice)
   }
   find('[role=status]').textContent=workshop?'راجع الإملاء ثم اضغط «راجع النص».':send.checked?'':'راجع السؤال ثم اضغط اسأل.'
   if(send.checked&&!workshop)ask()
  })
 })
 function line(title,text){
  const p=document.createElement('p'),b=document.createElement('strong')
  b.textContent=title;p.append(b,'\n'+text);log.append(p)
  while(log.childElementCount>12)log.firstElementChild.remove()
  log.scrollTop=log.scrollHeight
 }
 function reply(text,source){
  if(!valid())return
  answer=text;line(source,text);tools.hidden=!!workshop||!lastQuery
  if(auto.checked)player.querySelector('button').click()
 }
 function unload(message=''){
  clearTimeout(timer);worker?.terminate();worker=null;busy=false;ready=false
  state.textContent=message;local.onchange()
 }
 const fail=()=>unload('تعذّر تشغيل النموذج. المكتبة والأمثلة ما زالت متاحة.')
 const local=find('input[accept=".onnx"]')
 local.onchange=()=>{if(!worker)toggle.textContent=local.files.length?'تشغيل بالملف المحلي':'تحميل النموذج · نحو ٩٢٠ ميجابايت'}
 toggle.onclick=()=>{
  if(worker)return unload()
  if(!valid())return
  try{
   worker=new Worker('/arabic-worker.js',{type:'module'})
   toggle.textContent='إيقاف النموذج';state.textContent='جارٍ التحضير…'
   worker.onerror=fail
   worker.onmessage=({data})=>{
    if(!valid())return unload()
    if(data.error)return fail()
    if(data.progress!=null&&Number.isFinite(data.progress))state.textContent='تحميل النموذج '+data.progress+'٪'
    if(data.ready||data.answer){clearTimeout(timer);ready=true;busy=false;state.textContent='النموذج جاهز'}
    if(data.answer)reply(data.answer,'مسودة مولّدة · راجعها مع المعلّم')
   }
   worker.postMessage({file:local.files[0]})
  }catch{fail()}
 }
 async function ask(){
  const q=input.value.trim()
  if(!valid()||busy||!q)return
  if(device.pending){state.textContent='انتظر اكتمال الإجابة أو أوقف النموذج.';return}
  corrections.replaceChildren();cancel();root.stopSpeech();find('[role=status]').textContent='';input.value='';line('أنت',q)
  const token=++turn
  if(workshop){
   const result=workshop.respond(q)
   if(result.done)endWriting()
   else{input.value=result.draft||q;input.focus()}
   return reply(result.message,'تدريب كتابة · مراجعة ذاتية')
  }
  if(attached&&passage){
   const citation=attached.name+' · صفحة '+passage.page
   if(/^(اختبرني|سؤال|اسالني)$/.test(norm(q))){
    quiz=sourceQuiz(passage.text)
    return reply(quiz?.prompt||'جرّب مقطعًا أطول للتدريب.',citation)
   }
   if(quiz){
    const current=quiz
    quiz=null
    if(norm(q)===norm(current.answer))return reply('أحسنت، الإجابة مطابقة للنص. '+current.reason,citation)
    if(/^(الاجابه|الحل|مش عارف|استسلم)$/.test(norm(q))||q.split(/\s+/).length===1)
     return reply('الكلمة الواردة في النص هي '+current.answer+'. '+current.reason,citation)
   }
   if(/^(اقراها|عيد|كرر|تاني|كرر الاجابه)$/.test(norm(q)))return reply(passage.text,citation)
  }
  const follow=/^(وضح|بسط|اشرح تاني|هات مثال|ليه|مش فاهم|كمل|مثال|اختبرني|الاجابه)/.test(norm(q))
  const query=follow&&lastQuery?lastQuery:q
  lastQuery=query
  const hit=attached?.search(query)
  passage=hit
  if(follow&&!attached&&last&&norm(q)==='بسط'){
   return reply(last[1]+' مثال: '+last[2],'القاعدة باختصار')
  }
  const result=attached?(hit?{text:hit.text,source:attached.name+' · صفحة '+hit.page}:null):lookup(q,last,lessons,findLesson)
  if(attached&&!result)return reply('لم أجد ما يكفي في الصفحات المقروءة. جرّب كلمات من النص أو غيّر صفحة البداية.','ملفك')
  const fast=quick.checked&&result&&!attached&&!result.source&&!/اعرب|أعرب|في جملة|لماذا|حلل|اشرح بالتفصيل/.test(q)
  if(!fast&&(useModel.checked||device.ready)){
   state.textContent='المعلّم المحلي بيجهّز الشرح…'
   try{
    const payload={question:q,previous:follow?previous:'',passage:result?.topic?.[1]||result?.text||''}
    const res=await (device.ready?device.ask(payload):options.call({op:'localArabic',...payload}))
    if(token!==turn||!valid())return
    if(!res.answer)throw Error()
    state.textContent='';previous=res.answer;last=result?.topic
    if(result?.source)line(result.source,result.text)
    return reply(res.answer,'شرح محلي تجريبي · راجع الإجابة')
   }catch{
    if(token!==turn||!valid())return
    state.textContent='تعذّر الشرح المحلي، المكتبة متاحة.'
   }
  }
  last=result?.topic
  if(result){previous=result.text;return reply(result.text,result.source?'من درس · '+result.source:'مكتبة بيان')}
  const creative=/^(اكتب|صغ|الف|اقترح) (لي )?(جمله|عباره|وصفا|سطر)/.test(norm(q))
  if(!creative)return reply('مش لاقي إجابة موثوقة في مكتبة القواعد أو الدروس المتاحة. جرّب اسم القاعدة، أو اكتب «درس» وبعدها العنوان.','بيان')
  if(!ready){
   const subject=q.split(/\s+عن\s+/u)[1]?.slice(0,70)
   return reply((subject?'تخيّل مشهدًا عن '+subject+'. ':'اختر مشهدًا تعرفه. ')+'ابدأ بما تراه، ثم أضف صوتًا أو حركة، واختم بإحساسك. مثال: تتهادى القوارب فوق الموج، وأسمع نداء الصيادين فأشعر بالهدوء. لتوليد مسودة شغّل نموذج الكتابة الاختياري.','تدريب كتابة · مثال توضيحي')
  }
  busy=true;state.textContent='جارٍ التفكير…'
  timer=setTimeout(fail,120000)
  worker.postMessage({question:q.slice(0,120)})
 }
 find('form').onsubmit=e=>{e.preventDefault();e.stopPropagation();ask()}
 const suggestions=root.children[1],write=document.createElement('button')
 tools.className='talkFollow'
 for(const [label,question] of [['بسّط الإجابة','بسط'],['اقرأ آخر رد','repeat'],['تعديل سؤالي','']]){
  const b=document.createElement('button')
  b.type='button';b.textContent=label
  b.onclick=()=>{
   if(!valid()||busy||device.pending||workshop)return
   if(!question){input.value=lastQuery;input.focus();return}
   if(question==='repeat'){if(answer)player.querySelector('button').click();return}
   input.value=question;ask()
  }
  tools.append(b)
 }
 tools.hidden=true;suggestions.after(tools)
 const prompts=[...suggestions.children],submit=find('form .primary')
 function endWriting(){
  workshop=null;write.textContent='تدريب كتابة';submit.textContent='اسأل'
  prompts.forEach(b=>b.hidden=false)
  input.value='';input.placeholder='اكتب سؤالك هنا';input.setAttribute('aria-label','السؤال')
 }
 for(const b of prompts)b.onclick=()=>{input.value=b.textContent;ask()}
 endWriting()
 write.type='button'
 suggestions.append(write)
 write.onclick=()=>{
  if(!valid()||busy||device.pending)return
  cancel();root.stopSpeech();turn++;corrections.replaceChildren()
  if(workshop){endWriting();return}
  tools.hidden=true;workshop=writingWorkshop(options.grade)
  write.textContent='إنهاء التدريب';submit.textContent='راجع النص'
  input.placeholder='اكتب محاولتك هنا';input.setAttribute('aria-label','محاولتك')
  prompts.forEach(b=>b.hidden=true)
  reply(workshop.idea,'تدريب كتابة · نشاط إضافي');input.focus()
 }
 find('#resetTalk').onclick=()=>{
  endWriting();cancel();root.stopSpeech();if(busy)unload()
  corrections.replaceChildren();device.off();clearFile();state.textContent='';answer='';last=null;input.value='';log.textContent='ابدأ محادثة جديدة';find('[role=status]').textContent=''
 }
 function close(){
  device.off();unload();cancel.dispose();root.stopSpeech.dispose();observer.disconnect()
  window.speechSynthesis?.removeEventListener('voiceschanged',voices)
  dialog.removeEventListener('close',close)
 }
 const observer=new MutationObserver(()=>{if(!root.isConnected)close()})
 observer.observe(dialog,{childList:true});dialog.addEventListener('close',close)
}
