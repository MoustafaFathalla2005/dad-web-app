import {publicRequest} from './landing.js'
import {esc} from '../../shared/html.js'

export function formScript(owner,grade,title){
 const config=JSON.stringify({owner,grade,title})
 return `const config=${config}
function setup(){
 const props=PropertiesService.getUserProperties()
 if(props.getProperty('sheet'))return console.log(props.getProperty('sheet'))
 const form=FormApp.create(config.title)
 form.setCollectEmail(true)
 form.addTextItem().setTitle('اسم الطالب').setRequired(true)
 form.addTextItem().setTitle('رقم الموبايل المصري').setRequired(true)
 form.addCheckboxItem().setTitle('الموافقة').setChoiceValues(['أوافق على حفظ البريد والاسم والموبايل لدى منظم الاستمارة وإرسال البريد والاسم والموبايل ورابط الصورة الاختيارية الخاص للإدارة في بيان والاسم والموبايل للمعلم لمراجعة طلب الحجز']).setRequired(true)
 form.setConfirmationMessage('تم تسجيل الرد للمراجعة. انتظر تأكيد الإدارة.')
 const sheet=SpreadsheetApp.create(config.title)
 form.setDestination(FormApp.DestinationType.SPREADSHEET,sheet.getId())
 const log=sheet.getSheets()[0].setName('متابعة')
 log.appendRow(['رابط التعديل',form.getEditUrl()])
 log.appendRow(['رابط التسجيل',form.getPublishedUrl()])
 log.appendRow(['وقت الرد','حالة النقل'])
 ScriptApp.newTrigger('onBooking').forForm(form).onFormSubmit().create()
 props.setProperty('sheet',sheet.getUrl())
 console.log(sheet.getUrl())
}
function onBooking(event){
 const answers=event.response.getItemResponses()
 const log=SpreadsheetApp.openByUrl(PropertiesService.getUserProperties().getProperty('sheet')).getSheetByName('متابعة')
 let status='راجع الرد يدويًا'
 try{
  if(answers.length<3||answers.length>4||!answers[2].getResponse().length)return
  const payload={op:'requestSeat',grade:config.grade,owner:config.owner,firstName:answers[0].getResponse(),phone:answers[1].getResponse(),time:'flexible',consent:true}
  const email=event.response.getRespondentEmail?.()
  if(email)payload.email=email
  if(answers[3]&&answers[3].getItem().getType()===FormApp.ItemType.FILE_UPLOAD){
   const files=answers[3].getResponse()
   if(Array.isArray(files)&&files.length)payload.photo=files[0]
  }
  const res=UrlFetchApp.fetch('https://bayan-arabic-school.vercel.app/api/school',{method:'post',contentType:'application/json',headers:{'x-bayan':'1'},payload:JSON.stringify(payload),muteHttpExceptions:true})
  if(res.getResponseCode()===200&&JSON.parse(res.getContentText()).received)status='استلم بيان الطلب أو سبق استلامه'
 }finally{log.appendRow([event.response.getTimestamp(),status])}
}`
}
export function parseRows(text){
 const rows=text.trim().split(/\r?\n/).filter(x=>x.trim())
 if(!rows.length||rows.length>8)throw Error('اختر من صف واحد إلى ٨ صفوف في الساعة.')
 return rows.map(row=>{
  const [name,raw,...rest]=row.split(/\t|,|،|;/).map(x=>x.trim())
  const phone=(raw||'').replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[ -]/g,'').replace(/^\+?20/,'0').replace(/^1(?=\d{9}$)/,'01')
  if(rest.length||!/^01[0125]\d{8}$/.test(phone)||!/^['\p{L}\p{M} .-]{2,55}$/u.test(name))throw Error('راجع صفوف الاسم والموبايل من غير عناوين.')
  return {firstName:name,phone}
 })
}
export async function openForms(grade,title,modal){
 const {teachers}=await publicRequest({op:'catalog'})
 const options=teachers.filter(t=>t.levels.includes(grade))
 if(!options.length)return modal('التسجيل','لا يوجد معلّم معلن لهذا الصف.')
 modal('طلب انضمام · '+esc(title),`<div id="formBridge">
 <label>المعلم المعلن<select data-owner></select></label>
 <details open><summary>إنشاء Google Form مرتبط بجدول الردود</summary>
 <p>انسخ كود الربط، وافتح مشروعًا جديدًا لكل صف ومعلم. الصقه واحفظه وشغّل setup مرة واحدة بحسابك بعد مراجعة الأذونات. افتح رابط الجدول من سجل التنفيذ، ثم تبويب متابعة لنشر النموذج ونسخ رابطه. لا تغيّر ترتيب الأسئلة. للصورة اختياريًا أضف في آخر النموذج سؤال رفع ملف واحد من نوع صور واتركه غير إلزامي. يتطلب الرفع حساب Google. احتفظ بالملف خاصًا وامنح الإدارة فقط حق العرض.</p>
 <button type="button" data-copy>نسخ كود الربط</button> <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener noreferrer">فتح Google Apps Script ↗</a>
 <details><summary>مراجعة الكود</summary><textarea readonly rows="5" dir="ltr"></textarea></details>
 <p>راجع حالة كل رد في متابعة. حد الاستقبال ٨ طلبات في الساعة من نفس المصدر. عند التعثر استخدم الاستيراد للصفوف المتأخرة فقط. احتفظ بالجدول خاصًا.</p></details>
 <details><summary>استيراد من Excel أو Sheets</summary>
 <p>الصق عمودين فقط بالترتيب، الاسم ثم الموبايل، بدون عناوين. كل صف طلب للمراجعة، ولا يُنشأ حساب تلقائيًا.</p>
 <textarea data-rows rows="4" placeholder="اسم الطالب ثم رقم الموبايل"></textarea>
 <label><input type="checkbox" data-ok> حصلت على موافقة أصحاب البيانات للتسجيل مع المعلم المحدد</label>
 <button type="button" data-preview>معاينة</button><ol></ol><button type="button" data-send hidden>إرسال الطلبات للمراجعة</button></details>
 <p role="status"></p></div>`)
 const find=s=>document.querySelector('#formBridge '+s)
 const owner=find('select'),code=find('textarea'),rows=find('[data-rows]'),send=find('[data-send]'),ok=find('[data-ok]'),status=find('[role=status]'),list=find('ol')
 owner.replaceChildren(...options.map(t=>new Option(t.name+' · '+t.subject,t.id)))
 let batch=[]
 function reset(){
  send.hidden=true;list.replaceChildren();status.textContent=''
  code.value=formScript(owner.value,grade,'طلب انضمام · '+title+' · '+owner.selectedOptions[0].text)
 }
 reset()
 owner.onchange=()=>{ok.checked=false;reset()}
 rows.oninput=ok.onchange=reset
 find('[data-copy]').onclick=async()=>{
  try{await navigator.clipboard.writeText(code.value);status.textContent='تم النسخ'}
  catch{code.parentElement.open=true;code.select();status.textContent='انسخ الكود المحدد يدويًا'}
 }
 find('[data-preview]').onclick=()=>{
  reset()
  try{
   batch=parseRows(rows.value)
   if(!ok.checked)throw Error('أكد الموافقة أولًا.')
   for(const x of batch){const li=document.createElement('li');li.textContent=x.firstName+' · '+x.phone;list.append(li)}
   send.hidden=false
  }catch(e){status.textContent=e.message}
 }
 send.onclick=async()=>{
  if(send.disabled||send.hidden||!ok.checked)return
  const controls=[send,owner,rows,ok,find('[data-preview]')]
  controls.forEach(x=>x.disabled=true)
  let done=0
  try{
   for(const item of batch){
    const result=await publicRequest({...item,owner:owner.value,grade,op:'requestSeat',time:'flexible',consent:true})
    if(!result.received)throw Error('تعذر تأكيد الحفظ')
    list.children[done++].textContent+=' ✓'
   }
   status.textContent='تم استلام الطلبات أو سبق تسجيلها. راجع طلبات الانضمام.'
  }catch(e){status.textContent='مؤكد '+done+' · '+e.message}
  finally{
   rows.value=batch.slice(done).map(x=>x.firstName+'\t'+x.phone).join('\n')
   send.hidden=true;controls.forEach(x=>x.disabled=false)
  }
 }
}
