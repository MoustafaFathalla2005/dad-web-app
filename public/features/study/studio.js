import {lessonText} from './lesson-text.js'

const file64=file=>new Promise((resolve,reject)=>{
 const reader=new FileReader()
 reader.onload=()=>resolve(reader.result.split(',')[1])
 reader.onerror=reject
 reader.readAsDataURL(file)
})
export async function attachVoice(form,body){
 const voice=body.voice
 delete body.voice
 if(form.dataset.voiceBusy)throw Error('انتظر انتهاء تجهيز الصوت أو ألغِ العملية.')
 if(form.dataset.unreviewed)throw Error('راجع التسجيل ثم اعتمده، أو اختر «إزالة الصوت» للنشر بدونه.')
 if(voice?.size){
  if(voice.size+(body.file?.size||0)>3000000)throw Error('إجمالي الصوت والملف حتى ٣ ميجابايت')
  body.audioData=await file64(voice)
 }
}
export function studio(form,preview){
 const exam=form.id==='exam',standalone=form.id==='voiceDesk'
 const box=document.createElement('details')
 box.className='voiceUpload'
 box.innerHTML='<summary>إضافة قراءة صوتية من نُطق أو ملف MP3</summary>'+
 '<p>يعمل نُطق داخل المتصفح. أول تشغيل يحتاج تنزيل المحرك والنموذج. راجع الحركات والنطق قبل النشر.</p>'+
 (exam?'<p>هذا المقطع متاح أثناء المحاولة فقط للطالب. لا تضع الإجابات في النص أو الملف.</p>':'')+
 '<div class="actions"><button type="button" class="copyText">'+(exam?'نسخ نصوص الأسئلة فقط':'نسخ الشرح')+'</button><button type="button" class="readFile">قراءة PDF</button></div>'+
 '<input type="file" class="voicePDF" hidden accept="application/pdf"><select class="pageSource" aria-label="صفحة القراءة" hidden></select>'+
 '<label>نص القراءة فقط · التعديل هنا لا يغيّر المحتوى المكتوب<textarea class="voiceText" rows="4" placeholder="اكتب نصًا مشكولًا أو انسخه من المحتوى"></textarea></label>'+
 '<div class="actions"><label>سرعة التوليد<select class="pace"><option value=".85">بطيئة</option><option selected value="1">عادية</option><option value="1.15">أسرع</option></select></label><button type="button" class="generate">توليد الصوت</button><button type="button" class="stopVoice" hidden>إلغاء</button></div>'+
 '<p role="status" class="voiceStatus"></p><audio controls hidden preload="metadata" aria-label="مراجعة القراءة"></audio>'+
 '<div class="actions"><button type="button" class="saveVoice" hidden>تنزيل MP3</button><button type="button" class="approveVoice" hidden>اعتماد التسجيل</button><button type="button" class="removeVoice" hidden>إزالة الصوت</button></div>'+
 '<label>أو ارفع تسجيل MP3 جاهزًا<input type="file" name="voice" accept="audio/mpeg,.mp3"></label><small>إجمالي الصوت والمرفق حتى ٣ ميجابايت. ملف القراءة المنفصل لا يُنشر.</small>'
 const before=form.querySelector('#questions,button[type=submit]')||form.lastElementChild
 if(standalone){
  form.append(box)
  box.open=true
  findStandalone()
 }else before.before(box)
 function findStandalone(){
  box.querySelector('summary').textContent='تحويل نص أو صفحة PDF إلى تسجيل'
  box.querySelector('.copyText').hidden=true
  box.querySelector('[name=voice]').closest('label').hidden=true
  box.querySelector('small').textContent='التسجيل يظل على جهازك. يمكنك إرفاقه لاحقًا بدرس أو مراجعة أو واجب أو امتحان.'
 }
 const find=s=>box.querySelector(s)
 const input=find('.voiceText'),pace=find('.pace'),voice=find('[name=voice]'),audio=find('audio'),approve=find('.approveVoice'),remove=find('.removeVoice'),stop=find('.stopVoice'),status=find('.voiceStatus'),pages=find('.pageSource')
 const save=find('.saveVoice')
 save.onclick=()=>{
  if(!draft)return
  const link=document.createElement('a')
  link.href=URL.createObjectURL(draft);link.download='bayan.mp3';link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
 let worker,timer,clips=[],draft,version=0
 const say=s=>status.textContent=s
 const busy=yes=>{
  for(const c of box.querySelectorAll('button,input,textarea,select'))if(c!==stop)c.disabled=yes
  stop.hidden=!yes
  if(yes)form.dataset.voiceBusy='1'
  else delete form.dataset.voiceBusy
 }
 function cancel(){
  version++
  clearTimeout(timer)
  worker?.terminate()
  worker=null
  busy(false)
 }
 function clear(){
  cancel()
  draft=null
  voice.value=''
  preview(audio,null)
  save.hidden=remove.hidden=approve.hidden=true
  delete form.dataset.unreviewed
  say('')
 }
 const changed=()=>{
  if(draft){
   preview(audio,null)
   draft=null
   voice.value=''
   save.hidden=approve.hidden=true
   form.dataset.unreviewed='1'
   say('النص أو السرعة اتغيّر. أعد التوليد ثم اعتمد التسجيل.')
  }
 }
 const count=()=>say(input.value.length+' / 1500 حرف'+(input.value.length>1500?' · اختصر النص قبل التوليد':''))
 input.oninput=()=>{changed();count()}
 pace.onchange=changed
 function replace(value){
  if(!value?.trim())return say('لا يوجد نص للنسخ بعد.')
  if(input.value.trim()&&input.value!==value&&!confirm('استبدال نص القراءة الحالي؟'))return
  input.value=value
  changed();count()
 }
 find('.copyText').onclick=()=>replace(exam?[...form.querySelectorAll('#questions fieldset textarea')].map(t=>t.value).join('\n'):form.elements.text.value)
 pages.onchange=()=>replace(clips[pages.value]?.text)
 async function extract(file){
  if(!file?.size)return
  if(file.size>3000000)return say('اختر PDF حتى ٣ ميجابايت.')
  const job=++version
  busy(true);say('جارٍ قراءة الملف على جهازك…')
  try{
   const data=await lessonText(await file64(file))
   if(job!==version||!box.isConnected)return
   clips=data.sources.filter(x=>x.text.trim())
   pages.replaceChildren(...clips.map((x,i)=>new Option('صفحة '+x.page,i)))
   pages.hidden=clips.length<2
   replace(clips[0]?.text)
   say('راجع التشكيل والنص المستخرج · '+clips.length+' صفحات مقروءة من '+data.total+' · '+input.value.length+' حرف')
  }catch{if(job===version)say('تعذرت قراءة الملف. اكتب النص يدويًا أو اختر ملفًا آخر.')}
  finally{if(job===version)busy(false)}
 }
 const pick=find('.voicePDF')
 pick.onchange=()=>extract(pick.files[0])
 find('.readFile').onclick=()=>{
  const file=form.elements?.file?.files[0]
  if(file)extract(file)
  else{pick.value='';pick.click()}
 }
 function generate(){
  const text=input.value.trim()
  if(!text||text.length>1500||!/[ء-غف-ي]/u.test(text))return say('اكتب نصًا عربيًا حتى ١٥٠٠ حرف.')
  if(/[0-9٠-٩A-Za-z]/.test(text))return say('اكتب الأرقام والكلمات الأجنبية بحروف عربية أولًا حتى لا تُحذف من القراءة.')
  if(!/[ًٌٍَُِْ]/u.test(text)&&!confirm('النص بلا تشكيل وقد يُقرأ بشكل غير دقيق. هل تريد معاينته؟'))return
  const job=++version
  busy(true);say('جارٍ تجهيز محرك نُطق…')
  const fail=()=>{if(version===job){cancel();say('لم يكتمل التوليد. جرّب مقطعًا أقصر أو ارفع MP3.')}}
  try{
   worker=new Worker('/voice-worker.js',{type:'module'})
   timer=setTimeout(fail,120000)
   worker.onerror=fail
   worker.onmessage=({data})=>{
    if(job!==version)return
    if(!box.isConnected){cancel();return}
    if(data.progress)return say('توليد الجملة '+data.progress)
    cancel()
    if(data.error)return say(data.error)
    if(data.audio.size+(form.elements?.file?.files[0]?.size||0)>3000000)return say('اختصر التسجيل أو ارفع ملفًا أصغر.')
    voice.value=''
    draft=new File([data.audio],'bayan.mp3',{type:'audio/mpeg'})
    form.dataset.unreviewed='1'
    preview(audio,draft)
    save.hidden=remove.hidden=false
    approve.hidden=standalone
    say(standalone?'استمع للتسجيل ثم نزّله أو عدّل النص وأعد التوليد.':'استمع ثم اعتمد التسجيل، أو عدّل النص وأعد التوليد.')
   }
   worker.postMessage({text,speed:Number(pace.value)})
  }catch{fail()}
 }
 find('.generate').onclick=generate
 approve.onclick=()=>{
  if(!draft||audio.error||!audio.readyState)return say('انتظر تحميل الصوت وراجعه أولًا.')
  const files=new DataTransfer()
  files.items.add(draft);voice.files=files.files
  delete form.dataset.unreviewed
  approve.hidden=true
  say('تم اعتماد الصوت. سيُرفع مع النشر.')
 }
 voice.onchange=()=>{
  draft=null;delete form.dataset.unreviewed
  save.hidden=approve.hidden=true;remove.hidden=!voice.files.length
  preview(audio,voice.files[0]);say('')
 }
 remove.onclick=clear
 stop.onclick=()=>{cancel();say('تم الإلغاء.')}
 const lifecycle=new MutationObserver(()=>{if(!box.isConnected){cancel();preview(audio,null);lifecycle.disconnect()}})
 lifecycle.observe(form.closest('dialog'),{childList:true})
}
