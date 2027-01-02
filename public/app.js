import {groupDialog} from './features/experience/group-dialog.js'
import {reviewPlan,allocateReview} from './features/study/review-plan.js'
import {allowStudy} from './features/study/study-access.js'
import {examSections,guideLink} from './features/help/path.js'
import {essayGuide} from './features/study/tutor.js'
import {materialForm,prepareMaterial,downloadMaterial} from './features/study/uploads.js'
import {booksPage,currentTerm} from './features/study/books.js'
import {guardianView,dismissNotice,markSeen,inbox} from './core.js'
import {weekly,coach,adaptive,scan} from './features/experience/tools.js'
import {landing,publicRequest,showTeacher,booking,sendBooking} from './features/admissions/landing.js'
import {openForms} from './features/admissions/forms.js'
import {admissionsPanel,paintQueue,updateBadge} from './features/admissions/queue.js'
import {activatePreferences,preferenceBar,chooseMode,applyMode,installApp} from './features/experience/preferences.js'
import {progressCard,certificatePicker,certificateSheets} from './features/experience/progress.js'
import {forgetRoute,rememberRoute,readRoute} from './features/help/reload.js'

import {historyPanel,payrollPanel} from './payroll.js'
import {mountPrograms} from './programs.js'
let programRoute=''
import {startLogin,readyToLogin} from './features/help/manual.js'
import {shortcuts,identityEditor,applyIdentity} from './features/help/personal.js'
import {sidebar,wireMenu} from './features/help/menu.js'
import {names,pageVisible} from './features/help/navigation.js'
import {helpLink,helpIcon,aboutPage} from './features/help/about.js'
import {esc} from './shared/html.js'
import {contactStrip,contactForm,transferInfo,complaintsPage} from './features/community/panel.js'
import {questionStats,order,answersOf,pendingDraft} from './features/exams/attempt.js'
import {studyIndex,excerpts} from './features/study/search.js'
import {reviewPriorities,riskSignals,learningReport,insights,finishDue,permissions,allowed,act,view,day,empty,grades} from './core.js'
const $=s=>document.querySelector(s),app=$('#app'),dlg=$('dialog')
const date=x=>new Date(x).toLocaleString('ar-EG',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Cairo'})
let db,g=6,page=0,month=day().slice(0,7),dt=day(),demo,user,profile,exam,timer
const paths=['M3 10L12 3L21 10V21H14V14H10V21H3Z','M3 21Q3 13 10 13T17 21M10 3a4 4 0 1 0 .01 0M17 5Q24 9 17 12M19 15L22 20','M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21M8 15L11 18L16 13','M5 3H19V21H5ZM9 8H15M9 12H15M9 16H12','M2 4Q7 2 12 6Q17 2 22 4V20Q17 18 12 21Q7 18 2 20ZM12 6V21','M2 5H22V19H2ZM2 10H22M6 15H10','M10 4H3V20H10M8 12H22L17 7M22 12L17 17']
const icon=i=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true"><path d="'+(paths[i]||[null,null,null,null,null,null,null,paths[4],paths[2],paths[1],paths[3],paths[0],paths[3],paths[1],paths[1],paths[2],paths[1],paths[3],paths[4],paths[4],paths[3],paths[0],paths[1]][i])+'"/></svg>'
const brand='<div class="brand"><img src="/dad.svg?v=2" alt="" width="50" height="50">بيان</div>'
import {river} from './features/experience/river.js'
const btn=(label,op,id='',cl='')=>`<button type="button" class="${cl}" data-op="${op}" data-id="${id}">${label}</button>`
const primary=(l,o,i)=>btn(l,o,i,'primary'),submit=l=>'<button class="primary">'+l+'</button>'
const row=(l,r='')=>'<div class="row line"><div>'+l+'</div><div class="actions">'+r+'</div></div>'
const card=(title,body)=>'<article class="card"><h2>'+title+'</h2>'+body+'</article>'
const list=(a,fn)=>a.map(fn).join('')||'<p class="muted">لا توجد سجلات حتى الآن</p>'
const options=(a,v)=>a.map((x,i)=>'<option value="'+i+'" '+(v===i?'selected':'')+'>'+x+'</option>').join('')
const tag=x=>'<span class="tag">'+esc(x)+'</span>'
const pupils=()=>db.students.filter(s=>s.g===g&&(!batchId||batchNow()?.members.includes(s.id))), exams=()=>db.exams.filter(scoped), lessons=()=>db.lessons.filter(scoped)
const student=id=>db.students.find(s=>s.id===id),test=id=>db.exams.find(e=>e.id===id)
function notify(m){$('output').textContent=m;clearTimeout(timer);timer=setTimeout(()=>$('output').textContent='',3500)}
function privateFields(root){
 for(const field of root.querySelectorAll('input[name=username],input[type=password],input[name=otp]')){
  if(field.form)field.form.autocomplete='off'
  field.autocomplete='off'
  field.spellcheck=false
  field.setAttribute('autocorrect','off')
  field.setAttribute('autocapitalize','none')
  field.removeAttribute('list')
 }
}
function previewAudio(player,file){
 if(player.src)URL.revokeObjectURL(player.src)
 player.pause()
 player.removeAttribute('src')
 player.hidden=!file
 if(!file)return
 const src=URL.createObjectURL(file)
 player.src=src
 dlg.addEventListener('close',()=>{player.pause();URL.revokeObjectURL(src)},{once:true})
}
import {practice} from './features/study/reading.js'
import {studio,attachVoice} from './features/study/studio.js'
function modal(title,html){dlg.innerHTML='<div class="row"><h2>'+esc(title)+'</h2>'+btn('إغلاق','dismiss')+'</div>'+html+'<p class="error" role="alert"></p>';const f=dlg.querySelector('form:is(#lesson,#task,#exam,#slot)')
 if(f&&['lesson','task','exam'].includes(f.id))studio(f,previewAudio)
 if(f&&batchId)f.insertAdjacentHTML('afterbegin',tag('للمجموعة · '+batchNow().name))
 if(f&&db.isAdmin&&!batchId&&!f.querySelector("[name=owner]"))f.insertAdjacentHTML('afterbegin',ownerSelect());if(f&&db.isAdmin&&!demo)f.insertAdjacentHTML('afterbegin',accessForm(f.id));if(db?.office&&!db.isAdmin&&db.office.fees!==2){
 const fee=dlg.querySelector('form:is(#account,#add,#cohort) [name=fee]')
 if(fee){fee.readOnly=true;fee.value='0'}
 }
 privateFields(dlg);dlg.showModal()}
let trialRole=''
function clearTrial(){
 demo=null;user=null;manualTerm=0
 for(const key of Object.keys(demoFiles))delete demoFiles[key]
}
let pageBinding='',leaving=false
function changeLoginRole(role,verify=false){
 if(!verify)trialRole=''

 const box=$('#credentials')
 box.replaceChildren()
 if(!role)return
 box.innerHTML='<label>اسم المستخدم<input name="username" required readonly autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="48"></label>'+submit('متابعة')+'<p role="alert" class="error" id="loginError"></p>'
 if(verify){
  box.insertAdjacentHTML('afterbegin','<div class="trialLabel">تأكيد الأدمن لمعاينة حساب '+({S:'طالب',P:'ولي أمر',A:'مساعد'})[trialRole]+'</div>')
 }
 privateFields(box)
 startLogin(box,verify?'T':role,verify)
}
async function call(b,canRetry=true){
 if(b.op==='login'&&trialRole)b={...b,role:'T',preview:trialRole}
 if(demo&&b.op==='logout')clearTrial()
 if(demo){
 finishDue(demo)

 if(['complaint','linkFamily','invite','passQR','device','login'].includes(b.op))throw Error('هذه الخدمة متاحة للحسابات الحقيقية فقط')
 else if(['password','faculty'].includes(b.op))throw Error('متاح للحساب الفعلي فقط');else if(b.op==='code'||b.op==='assistant'&&b.rotate)throw Error('إصدار الرموز متاح في النسخة المتصلة فقط')
 else if(b.op==='audio')return {data:demoFiles['voice:'+(b.lesson||b.task||b.exam)]};else if(b.op==='pdf')return {data:demoFiles[b.lesson||b.task+(b.id?':'+b.id:'')]};else if(b.op!=='state'){let temp=structuredClone(demo);act(temp,user,{...b,pdfServer:b.data?'demo':'',audioServer:b.audioData?'demo':''});if(b.audioData)demoFiles['voice:'+temp[b.op+'s'][0].id]=b.audioData;if(b.data)demoFiles[b.op==='lesson'?temp.lessons[0].id:b.op==='task'?temp.tasks[0].id:b.task+':'+user]=b.data;demo=temp;if(b.op==='draft')return {saved:true};if(b.op==='account')return {...view(demo,user),code:'DEMO-'+crypto.randomUUID().slice(0,8)}}
 return user==='P:sample'?guardianView(demo,user):view(demo,user)
 }
 if(b.op==='login')pageBinding=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')
 if(!pageBinding)return {login:true}
 const binding=pageBinding
 const r=await fetch('/api/school',{cache:'no-store',keepalive:leaving&&['draft','endVideo'].includes(b.op),signal:AbortSignal.timeout(b.op==='localArabic'?110000:b.data?60000:18000),method:'POST',headers:{'Content-Type':'application/json','X-Bayan':'1','X-Bayan-Page':binding},body:JSON.stringify(db?.assistant?{context:db.context,...b}:b)})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('الخادم غير متاح حاليًا. أعد المحاولة.')
 const x=await r.json()
 if(leaving||binding!==pageBinding)throw Error('انتهت الصفحة')
 // Retry only an explicitly rejected version conflict, never a payment or submission.
 if(r.status===409&&canRetry&&['offer','start'].includes(b.op)&&live){
  const current=live
  await new Promise(resolve=>setTimeout(resolve,250+Math.random()*350))
  if(live===current&&pageBinding===binding&&!leaving)return call(b,false)
 }
 if(x.login&&b.op!=='login')pageBinding=''
 if(x.sandbox){
  demo=x.sandbox;user=x.user;trialRole=''
  return user==='P:sample'?guardianView(demo,user):view(demo,user)
 }
 if(x.demo)throw Error('الخادم غير متاح حاليًا')
 if(b.op==='login'&&x.needsFactor)throw Object.assign(Error(x.error),{needsFactor:true})
 if(x.error)throw Error(x.error==='رمز الدخول غير صحيح'?'راجع نوع الحساب واسم المستخدم وكلمة المرور.':x.error)
 return x
}
const demoFiles={}
const staff=()=>db.teacher||db.assistant
const can=op=>op==='pay'&&db.office&&!db.isAdmin?!!db.office.fees:(db.teacher&&(op!=='pay'||db.billing))||db.assistant&&allowed(db,op)
const visible=i=>pageVisible(db,can,i)
let publicInfo,clockSkew=0
let catalogue=[],queueVersion=0
async function getCourses(){
 const result=await publicRequest({op:'catalog'})
 catalogue=result.teachers
 showTeacher(catalogue)
 return catalogue
}
async function syncRequests(change){
 if(demo||!db.teacher)return
 const version=++queueVersion,session=pageBinding
 const result=await call(change||{op:'admissions',countOnly:!$('#requests')})
 if(version!==queueVersion||session!==pageBinding||!db.teacher)return
 if(Number.isInteger(result.count)){
  if(result.count>(db.admissionCount??result.count))notify('وصل طلب انضمام جديد')
  db.admissionCount=result.count
  updateBadge(result.count)
  return
 }
 if(!result.requests)throw Error('أعد تسجيل الدخول لتحديث الطلبات.')
 db.admissionCount=result.requests.filter(x=>x.state==='new').length
 updateBadge(db.admissionCount)
 if($('#requests'))paintQueue($('#requests'),result.requests,db,grades)
}
function refreshRequests(){
 syncRequests().catch(()=>{if($('#requests'))$('#requests').textContent='تعذّر التحديث. أعد المحاولة.'})
}
setInterval(()=>{if(!document.hidden&&db?.teacher&&!dlg.open&&!$('#requests'))refreshRequests()},90000)
let personal={},pendingMenu=Promise.resolve(),lastVisited=null
function commitMenu(patch){
 const current=personal
 Object.assign(current,patch)
 if(demo)return Promise.resolve(true)
 const binding=pageBinding
 pendingMenu=pendingMenu.then(async()=>{
  if(!binding||binding!==pageBinding||current!==personal)return false
  try{
   const result=await call({op:'myMenu',patch})
   if(!result.menu)throw Error()
   return true
  }catch{
   if(binding===pageBinding)notify('تعذر حفظ التخصيص على حسابك. راجع الاتصال.')
   return false
  }
 })
 return pendingMenu
}
function openShortcuts(){
 if(!db||db.login||dlg.open||location.hash==='#about'||!visible(0))return
 const prefs=personal
 shortcuts({db,can,prefs,modal,commit:async patch=>{
  if(prefs!==personal)return false
  const ok=await commitMenu(patch)
  const current=$('.rail')
  if(ok&&patch.pages&&current&&prefs===personal){
   current.outerHTML=sidebar(db,can,page,brand,prefs)
   wireMenu(prefs,commitMenu)
   applyIdentity(publicInfo?.identity)
   if(db.teacher)updateBadge(db.admissionCount||0)
  }
  return ok
 },go:i=>{
  if(!visible(i))return
  dlg.close();dlg.replaceChildren();page=i;render();window.scrollTo(0,0)
 }})
}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&(e.code==='KeyK'||e.key.toLowerCase()==='k')&&!db?.login&&!db?.independent&&!programRoute&&!dlg.open&&location.hash!=='#about'){
  e.preventDefault()
  openShortcuts()
 }
})
const pendingExitKey='bayan.exit.v1'
let exitBinding='',exitBusy=false
async function confirmExit(binding){
 if(exitBusy||leaving)return
 exitBinding=binding
 exitBusy=true
 try{sessionStorage.setItem(pendingExitKey,binding)}catch{}
 app.innerHTML='<main class="exit-status" role="status"><h2>جارٍ تأكيد الخروج…</h2><p>تم إخفاء بياناتك. ننتظر تأكيد الخادم.</p></main>'
 try{
  const r=await fetch('/api/school',{method:'POST',cache:'no-store',keepalive:true,signal:AbortSignal.timeout(12000),
   headers:{'Content-Type':'application/json','X-Bayan':'1','X-Bayan-Page':binding},body:JSON.stringify({op:'logout'})})
  if(!(r.ok||r.status===401)||(await r.json()).login!==true)throw Error()
 }catch{
  if(!leaving){
   app.innerHTML='<main class="exit-status" role="alert"><h2>تعذّر تأكيد الخروج</h2><p>بياناتك مخفية. سنحاول تلقائيًا عند عودة الاتصال.</p><button type="button" class="primary">إعادة المحاولة</button></main>'
   app.querySelector('button').onclick=()=>confirmExit(binding)
  }
  return
 }finally{exitBusy=false}
 try{sessionStorage.removeItem(pendingExitKey)}catch{}
 exitBinding=''
 if(!leaving)render()
}
window.addEventListener('online',()=>{if(exitBinding)confirmExit(exitBinding)})
function render(){
 if(exitBinding)return
 if(db.login){programRoute='';personal={};lastVisited=null;trialRole=''}

 if(db.contacts)publicInfo=db.contacts
 if(!db.login&&(db.independent||programRoute&&db.programAccess&&!demo)){
  mountPrograms(app,{call,notify,modal,independent:db.independent,selected:programRoute,select:id=>programRoute=id})
  return
 }
 if(location.hash==='#about'){
  app.innerHTML=aboutPage(db,can,grades,publicInfo)
  applyIdentity(publicInfo?.identity)
  return
 }
 renderPage()
 if(!demo&&db.programAccess){
  const group=app.querySelector(db.isAdmin?'details[data-section="13"]>div':'details[data-section="8"]>div')
  const link='<button type="button" data-op="programs" aria-label="التدريبات والحصص الخاصة"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v8"/></svg><span class="linkName">التدريبات والحصص الخاصة</span></button>'
  if(group)group.insertAdjacentHTML('beforeend',link)
  else if(!app.querySelector('aside'))app.querySelector('main')?.insertAdjacentHTML('beforeend',link)
 }
 applyIdentity(publicInfo?.identity)
 if(demo&&!db.login)app.querySelector('main')?.insertAdjacentHTML('afterbegin','<div class="trialLabel">تجربة معزولة · بيانات وهمية تُمسح عند الخروج أو التحديث</div>')
 wireMenu(personal,commitMenu)
 if(!db.login&&visible(page)&&lastVisited!==page){
  if(lastVisited!==null&&personal.recent?.[0]!==page)commitMenu({recent:[page,...(personal.recent||[]).filter(i=>i!==page)].slice(0,5)})
  lastVisited=page
 }
 if(page===21&&db.isAdmin&&!demo)watchHealth()
 app.querySelector('main')?.insertAdjacentHTML('beforeend',helpLink())
 if(db.teacher&&!demo){
  if(page===22||db.admissionCount===undefined)refreshRequests()
  else updateBadge(db.admissionCount)
 }
}
async function readDirectory(){
 const start=performance.now()
 const res=await fetch('/api/school',{method:'POST',headers:{'Content-Type':'application/json','X-Bayan':'1'},body:JSON.stringify({op:'directory'}),signal:AbortSignal.timeout(10000)})
 const data=await res.json()
 if(!res.ok||!data.contacts)throw Error('تعذّر قراءة بيانات التواصل')
 if(db.login){
  publicInfo=data.contacts
  applyIdentity(publicInfo.identity)
  if($('#publicContacts'))$('#publicContacts').innerHTML=contactStrip(publicInfo,true)
 }
 return Math.round(performance.now()-start)
}
function renderPage(){
 const banner=location.port==='32777'?'<div class="demo">بيئة تدريب محلية معزولة · لا تستخدم بيانات حقيقية</div>':demo?'<div class="demo">نسخة تجريبية ببيانات وهمية · التحديث يمسح التغييرات · لا تدخل بيانات حقيقية</div>':''
 if(db.login){
  app.innerHTML=banner+landing(brand,river,`<form id="login" autocomplete="off"><h1>أهلًا بك</h1><p class="muted">منصة المعلم والطلاب</p> ${'<label>تسجيل الدخول بصفة<select name="role" autocomplete="off" required><option value="" selected disabled>اختر نوع الحساب</option><option value="T">الأدمن</option><option value="F">المعلم</option><option value="A">المساعد</option><option value="S">الطالب</option><option value="P">ولي الأمر</option><option value="D">الدورات والحصص الخاصة</option></select></label><div id="credentials"></div><p><small>'+(location.hostname==='127.0.0.1'||location.hostname==='localhost'?'نسخة محلية · الحسابات والبيانات منفصلة عن الموقع العام.':'الطلاب يحصلون على بيانات الدخول من المعلم.')+'</small></p>'}</form>`)
  if(!navigator.onLine)$('#login').insertAdjacentHTML('afterbegin','<p role="alert">أنت غير متصل بالإنترنت. أعد الاتصال لتسجيل الدخول.</p>')
  if(!demo){if(catalogue.length)showTeacher(catalogue);else getCourses().catch(()=>{})}
  else $('[data-op=bookSeat]').hidden=true
  return
 }
 if(db.guardian){familyHome();return}
 if(staff()&&!db.levels.length){app.innerHTML='<main>'+bell()+contextPicker()+card('لا توجد صفوف مسندة حاليًا','<p>راجع المسؤول لتحديد الصفوف المسموحة.</p>'+btn('تحديث','refresh')+btn('خروج','logout'))+'</main>';return}
 if(!db.levels.includes(g))g=db.levels[0]
 if(!staff()||!batchNow()||![0,1,2,3,4,5,7,8,12].includes(page))batchId=''
 if(!visible(page))page=0;let t=staff(),a=pupils(),p=a[0],total=a.reduce((n,s)=>n+(balance(s).paid),0),due=a.reduce((n,s)=>n+(s.fee||0),0),present=a.filter(s=>s.days?.[dayKey(day())]==='حاضر').length
 const stat=(i,l,v)=>{
  const link=visible(i)
  const body=icon(i)+'<span>'+l+'</span><strong><bdi>'+v+'</bdi></strong>'
  return link?'<button type="button" class="stat" data-op="nav" data-id="'+i+'">'+body+'</button>':'<div class="stat">'+body+'</div>'
 }
 let events=db.events.filter(scoped)
 let content=''
 if(!t&&(page===0||page===10))content=studentHome(p)+progressCard(p,exams(),db.tasks,lessons())
 if(t&&page===0)content=`<div class="hero vista">${river}<div><p>${new Date().toLocaleDateString('ar-EG',{dateStyle:'full',timeZone:'Africa/Cairo'})}</p><h1>${db.teacher?'أهلًا، '+(db.isAdmin?esc(db.admin):esc(db.instructor)):'لوحة المساعد'}</h1><p>${grades[g]} · ${esc(db.subject||'منصة بيان')}</p>${visible(8)?btn('جدول اليوم','nav',8):''}${visible(22)?btn('طلبات الانضمام','nav',22):visible(4)?btn('الدروس','nav',4):''}</div></div>
 <div class="grid">${stat(1,t?'طلاب الصف':'أيام الحضور',t?a.length:Object.values(p.days).filter(v=>v==='حاضر').length)}${stat(2,t?'حضور اليوم':'أيام الغياب',t?present+' / '+a.length:Object.values(p.days).filter(v=>v==='غائب').length)}${can('grade')?stat(3,'الامتحانات',exams().length):stat(8,'المواعيد',db.slots.filter(x=>x.g===g).length)}${can('pay')?stat(5,'المحصّل · '+month,total+' ج'):stat(4,'الدروس',lessons().length)}</div>
 <div class="cols"><div>${activityFeed(events)}</div><div>${can('grade')?card('الامتحانات الأخيرة',examList(exams().slice(0,3))):''}${card('آخر الدروس',list(lessons().slice(0,3),l=>row(esc(l.title),btn('قراءة','openLesson',esc(l.id)))))}</div></div>`
 if(db.isAdmin&&page===0){
  const tile=(i,title,detail,op,id)=>'<button type="button" data-op="'+op+'" data-id="'+id+'"><span>'+icon(i)+'</span><div><b>'+title+'</b><small>'+esc(detail)+'</small></div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>'
  const shortcuts='<section class="setupPanel"><h2>إعداد المنصة</h2><div>'+
   tile(1,'إدارة المعلمين','الحسابات النشطة · '+db.teachers.filter(x=>x.active).length,'nav',14)+
   tile(3,'إدارة المساعدين','الحسابات النشطة · '+(db.members||[]).filter(m=>!m.disabled).length,'nav',9)+
   tile(4,'ملخص الصف',grades[g],'summary','')+'</div></section>'
  content=content.replace('<div class="cols">',shortcuts+'<div class="cols">')
 }
 if(page===1)content=card('طلاب الصف · '+a.length+' / 50',(staff()?btn('استمارة Google وExcel','forms'):'')+((db.office&&!db.isAdmin?db.accounts:db.teacher)&&!batchId?primary('＋ إنشاء حساب طالب','account')+btn('إضافة أسماء دفعة واحدة','add'):'')+'<input aria-label="بحث" id="search" placeholder="ابحث باسم الطالب">'+list(a,s=>row(esc(s.name)+'<br><small>'+(db.assistant||db.faculty&&!db.accounts?'':esc(s.username||'لم يصدر حساب'))+(s.disabled?' · موقوف':'')+'</small>',tag(s.days?.[dayKey(day())]||'لم يسجل')+btn('ملف الطالب','profile',s.id))))
 if(page===1&&(db.faculty||db.assistant))content+=linksPanel()
 if(page===16)content=guardianAdmin()
 if(page===17)content=(db.teacher?btn('شهادات تقدير','awards'):'')+reportPage()
 if(page===18)content=bankPage()
 if(page===19)content=booksPage(db,g,manualTerm)
 if(page===2&&!can('roll'))content=card('سجل الحضور',list(a,s=>row(esc(s.name),tag(s.days[dayKey(dt)]||'غير مسجل'))));else if(page===2)content=card('سجل الحضور',t?`<form id="roll"><label>تاريخ الحصة<input type="date" id="dt" value="${dt}" max="${day()}"></label>${btn('تحديد الكل حاضر','all')}${list(a,s=>row(esc(s.name),'<select aria-label="حالة الحضور" name="'+s.id+'">'+['','حاضر','غائب','بعذر'].map(x=>'<option value="'+x+'" '+(s.days[dayKey(dt)]===x?'selected':'')+'>'+(x||'غير مسجل')+'</option>').join('')+'</select>'))}${submit('حفظ الحضور')}</form>`:history(p))
 if(page===3)content=(can('grade')?card('إعداد امتحان',primary('＋ إنشاء امتحان','exam')+btn('＋ شامل من عدة دروس','comprehensive')+btn('اختيار من بنك الأسئلة','bankExam')):'')+
 examSections(exams(),examList,card,can('grade'))


 if(page===4||page===7)content=library(page===7)+studyBox()
 if(page===7&&can('grade'))content=card('أسئلة المراجعة',btn('بنك الأسئلة','nav',18)+btn('إنشاء شامل','comprehensive'))+content
 if(page===8)content=calendar()
 if(page===9)content=assistantSettings()
 if(page===11)content=overview();if(page===12)content=taskList();if(page===13)content=securityPanel()+settings();if(page===14)content=teacherList();if(page===15)content=assignList()
 if(page===5)content=ledger()
 if(page===20)content=btn('تحديث الشكاوى','refresh')+complaintsPage(db,p?.id,g)
 if(!t&&page===0)content+=card('أدوات الطالب',(demo?'':btn('بطاقة الحضور QR','passQR'))+btn('تدريب متكيف','adaptive')+(demo?'':btn('دعوة صديق','invite')))+coach(exams(),lessons())
 if(page===2&&db.teacher&&batchId&&dt===day())content=card(esc(batchNow().name),btn('مسح QR للحصة الحالية','scanQR')+'<p>أو سجّل يدويًا. اضغط حفظ الحضور بعد المراجعة.</p>')+content

 if(page===22)content=admissionsPanel()
 if(page===21&&db.isAdmin)content=card('هوية المنصة',btn('ألوان المنصة والشعار','identity'))+card('نظرة عامة',row('محاولات جارية',tag(db.students.reduce((sum,s)=>sum+Object.values(s.work||{}).filter(a=>!a.end).length,0)))+row('شكاوى مفتوحة',tag(db.complaints?.filter(c=>!c.closed).length||0))+btn('تحديث','refresh'))+(demo?'':card('تقارير الإدارة',btn('ملخص الإدارة · n8n وواتساب وتيليجرام','automation')))+card('النسخ الاحتياطي ومتابعة الخدمة','<p id="watch" role="status">جارٍ الفحص…</p>'+btn('قياس الاتصال بقاعدة البيانات','health')+'<p id="healthStatus" role="status">يقيس زمن قراءة بيانات التواصل من جهازك.</p>')+card('التواصل والحجز والدفع',contactForm(publicInfo))

 const plan=page===0&&!t&&canStudy()?reviewPlan(exams(),p,lessons()):null
 if(page===0){
  const review=plan?.choices||[]
  const destinations=[4,12,3,8].filter(visible)
  const links=destinations.map(i=>btn(icon(i)+'<span>'+esc(names[i])+'</span>','nav',i)).join('')
  if(links){
   const quick=dailyHub(review)+(review.length?reviewControls(plan.model):'')+'<nav class="todayLinks" aria-label="وصول سريع">'+links+'</nav>'
   const split=content.indexOf('<div class="cols">')
   content=split<0?content+quick:content.slice(0,split)+quick+content.slice(split)
  }
 }
 const pageMenu='<details class="pageMenu"><summary><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>أدوات الصفحة</summary><div>'+guideLink(page,db)+(db.isAdmin&&!demo?btn('صلاحيات الإدارة','officeOpen'):db.office?.settings?btn('إعدادات النشر','officeOpen'):'')+'</div></details>'
 const gradeControl=t?'<select id="grade" aria-label="الصف">'+db.levels.map(i=>'<option value="'+i+'" '+(g===i?'selected':'')+'>'+grades[i]+'</option>').join('')+'</select>':tag(grades[g])
 app.innerHTML=sidebar(db,can,page,brand,personal)+'<section>'+(demo?'':banner)+'<main class="workspace">'+bell()+contextPicker()+'<header class="pageHead"><div>'+tag(db.isAdmin?'الأدمن':db.teacher?'المعلم':db.assistant?'المساعد':'الطالب')+'<h1>'+names[page]+'</h1>'+(t?'':gradeControl)+'</div>'+pageMenu+'</header>'+batchPicker(t?gradeControl:'')+content+'</main></section>'
 if($('#studyMinutes')){
  const choices=plan.choices
  const picker=$('#studyMinutes')
  picker.onchange=()=>renderBudget(choices,Number(picker.value))
  picker.onchange()
 }
 if($('#findLesson'))bindShelf()
 if(page===8&&can('slot'))bindCalendar()
 const menu=app.querySelector('.pageMenu')
 menu.onkeydown=e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}}
 menu.addEventListener('click',e=>{if(e.target.closest('a,button'))menu.open=false})
 menu.addEventListener('focusout',e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget))menu.open=false})
}
function history(s){
 const rows=Object.entries(s.days).filter(x=>x[1]).map(([k,v])=>{
 const [a,d]=k.split(':')
 return {date:d||a,label:d?db.groups.find(x=>x.id===a)?.name||'مجموعة سابقة':'عام',v}
 }).sort((a,b)=>b.date.localeCompare(a.date))
 return list(rows,x=>row(x.date+' · '+esc(x.label),tag(x.v)))
}
function status(e,s){let a=s.work[e.id];return !a&&e.opens>Date.now()+clockSkew?'لم يفتح بعد':!a&&e.lastEntry&&e.lastEntry<=Date.now()+clockSkew?'انتهى الدخول':a?.end?a.withheld?'لم تُنشر الدرجة':a.pending?'بانتظار التصحيح':a.score+' / '+e.q.length:a?Date.now()>a.start+60000*e.minutes?'انتهى الوقت':'بدأ الحل':'لم يبدأ'}
function shareButton(type,x){
 const key=type+':'+x.id
 return (db.isAdmin?btn(x.access?'مشاركة · مخصّصة':'مشاركة','shareOpen',key):'')+
 (['lesson','exam'].includes(type)&&(db.faculty||db.assistant&&can(type==='exam'?'grade':type))&&!x.readOnly&&x.accessibleEdit?btn('تعديل','reviseOpen',key):'')
}
function accessForm(type,x={}){
 const group=x.batch?db.groups.find(c=>c.id===x.batch):x.id?null:batchNow()
 const people=db.students.filter(p=>p.g===(x.g??g)&&(!group||group.members.includes(p.id))&&(!x.target||p.id===x.target))
 const field=(k,label,ids)=>'<div class="shareSet"><strong>'+label+'</strong><select aria-label="'+label+'" data-list="'+k+'"><option value="all">النطاق المعتاد</option><option value="some" '+(ids?'selected':'')+'>أشخاص محددون فقط</option></select><div class="sharePeople" '+(ids?'':'hidden')+'>'+people.map(p=>'<label><input type="checkbox" data-person="'+k+'" value="'+esc(p.id)+'" '+(ids?.includes(p.id)?'checked':'')+'> '+esc(p.name)+'</label>').join('')+'</div></div>'
 const staffList=x.access?.staff
 const team=[...db.teachers.filter(t=>(type!=='group'||t.id===(x.owner||'F'))&&t.active&&t.levels.includes(x.g??g)).map(t=>['F:'+t.id,'معلم · '+t.name]),...db.members.filter(a=>!a.disabled&&a.links.some(l=>l.levels.includes(x.g??g)&&(!x.owner||x.owner===l.lead))).map(a=>['A:'+a.id,'مساعد · '+a.username])]
 return '<details class="shareOptions" '+(x.id?'open':'')+'><summary>مشاركة · تحديد من يرى المحتوى</summary><small>النطاق المعتاد هو الصف أو المجموعة وفريق المعلم. اختيار أشخاص دون تحديد أسماء يخفي القسم عنهم جميعًا. الأدمن يحتفظ بصلاحياته.</small>'+(['bank','group'].includes(type)?'':field('students','الطلاب',x.access?x.recipients:null))+(type==='exam'?field('results','إظهار النتيجة للطالب وولي أمره',x.access?.results):'')+'<div class="shareSet"><strong>فريق التدريس</strong><select aria-label="فريق التدريس" data-list="staff"><option value="all">الفريق المعتاد</option><option value="some" '+(staffList?'selected':'')+'>تحديد الأشخاص</option></select><div class="sharePeople" '+(staffList?'':'hidden')+'>'+team.map(([key,label])=>{
 const member=staffList?.find(a=>a.id===key)
 return '<label>'+esc(label)+'<select data-team="'+esc(key)+'"><option value="">غير مشارك</option><option value="read" '+(member&&!member.edit&&!member.marks?'selected':'')+'>عرض فقط</option>'+(['exam','task'].includes(type)?'<option value="marks" '+(member?.marks&&!member.edit?'selected':'')+'>عرض مع الدرجات والتسليمات</option>':'')+(type==='resource'?'':'<option value="edit" '+(member?.edit?'selected':'')+'>عرض وتعديل في حدود الدور</option>')+'</select></label>'
 }).join('')+'</div></div></details>'
}
function accessValue(f){
 const pick=k=>f.querySelector('[data-list="'+k+'"]')?.value==='some'?[...f.querySelectorAll('[data-person="'+k+'"]:checked')].map(e=>e.value):null
 return {students:pick('students'),results:pick('results'),staff:pick('staff')?[...f.querySelectorAll('[data-team]')].filter(e=>e.value).map(e=>({id:e.dataset.team,edit:e.value==='edit',marks:e.value==='marks'})):null}
}
dlg.addEventListener('change',e=>{if(e.target.matches('[data-list]'))e.target.nextElementSibling.hidden=e.target.value!=='some'})
function examList(arr){return list(arr,e=>{let p=pupils()[0],t=staff(),a=p?.work[e.id];return row('<b>'+esc(e.groupTitle?e.groupTitle+' · '+e.title:e.title)+'</b><br><small>'+esc(e.subject||'اللغة العربية')+examTopics(e)+(e.opens?' · يفتح '+date(e.opens):'')+(e.lastEntry?' · آخر دخول '+date(e.lastEntry):'')+' · '+e.minutes+' دقيقة · '+(e.count??e.q.length)+' سؤال · '+(e.closed?'مغلق':'مفتوح')+'</small>',t?shareButton('exam',e)+(e.hideMarks?'':btn('المتابعة','monitor',e.id))+(can('grade')&&!e.readOnly?btn(e.closed?'فتح':'إغلاق','close',e.id):''):tag(status(e,p))+(a?.end?(a.withheld?'':btn('مراجعة','review',e.id)):e.closed?'':primary(a?'متابعة':'ابدأ','start',e.id)))})}

function showProfile(id){
 profile=id;let s=student(id);if(db.assistant){modal(s.name,(can('note')?'<form id="note"><textarea required name="note">'+esc(s.note)+'</textarea>'+submit('حفظ الملاحظة')+'</form>':'')+(can('grade')?examList(exams()):'')+history(s));return}
 modal(s.name,(db.office?.accounts&&s.username?row('اسم الدخول',esc(s.username)):'')+(db.accounts?btn('تعديل الحساب','edit',id)+(db.assistant?'':btn('تعيين كلمة مرور','code',id)):'')+btn('طباعة','print')+'<form id="note"><label>ملاحظة خاصة بالمعلم<textarea required name="note">'+esc(s.note)+'</textarea></label>'+submit('حفظ الملاحظة')+'</form><h3>النتائج</h3>'+list(exams(),e=>row(esc(e.title),tag(status(e,s))+(s.work[e.id]?.end?btn('الإجابات','review',e.id):'')))+'<h3>الحضور</h3>'+history(s)+(db.billing?'<h3>المدفوعات</h3>'+list(Object.entries(s.fees),x=>row(x[0],x[1]+' ج.م')):'')+'<h3>النشاط</h3>'+list(db.events.filter(x=>x.s===id),x=>row(esc(x.label),date(x.at))))
}
function monitor(id){
 exam=id;let e=test(id)
 const stats=can('grade')?questionStats(e,rosterFor(e)):[]
 const details=stats.length?'<details><summary>تحليل أخطاء الاختيار من متعدد</summary>'+stats.map(x=>row(esc(x.text),tag(x.missed+' خطأ من '+x.total+' · '+(x.total?Math.round(100*(x.total-x.missed)/x.total)+'٪ صحيح':'لا توجد إجابات')+(x.total>=3&&x.missed/x.total>=.5?' · يُقترح إعادة الشرح':'')))).join('')+'</details>':''
 const filters='<div class="markTools"><input type="search" placeholder="ابحث باسم الطالب" aria-label="اسم الطالب"><select aria-label="حالة الإجابة"><option value="">كل الطلاب</option><option value="waiting">لم يبدأ</option><option value="live">بدأ الحل</option><option value="pending">بانتظار التصحيح</option><option value="done">تم التسليم والتصحيح</option></select><span role="status"></span></div>'
 modal(e.title,filters+details+btn('تحديث الحالات','monitor',id)+(can('monitor')?cameraPanel(false):'')+list(rosterFor(e),s=>{let a=s.work[id];return row('<b data-attempt="'+(!a?'waiting':!a.end?'live':a.pending?'pending':'done')+'">'+esc(s.name)+'</b>'+(a?'<br><small>بدأ '+date(a.start)+(a.variant?' · نموذج '+a.variant:'')+(a.end?' · سلّم '+date(a.end):'')+'</small>':''),tag(status(e,s))+(a&&!a.end&&can('monitor')?btn('مشاهدة مباشرة','watch',s.id):'')+(can('monitor')&&s.exceptions?.[id]==='waiting'?btn('قبول الإعفاء','permit',s.id)+btn('رفض الطلب','deny',s.id):'')+(a?.end&&can('grade')?btn('مراجعة','mark',s.id):''))}))
 const tools=dlg.querySelector('.markTools')
 const apply=()=>{
  const term=tools.querySelector('input').value.trim(),state=tools.querySelector('select').value
  let count=0
  for(const name of dlg.querySelectorAll('[data-attempt]')){
   const show=name.textContent.includes(term)&&(!state||name.dataset.attempt===state)
   name.closest('.line').hidden=!show
   if(show)count++
  }
  tools.querySelector('span').textContent=count+' طالب'
 }
 tools.oninput=apply;apply()
}
function review(id){
 exam=id;let e=test(id),s=staff()?student(profile):pupils()[0],a=s.work[id]
 modal(e.title,'<form id="gradeForm">'+(a.auto?tag('تسليم تلقائي'):'')+tag(date(a.end))+esc(s.name)+' · '+tag(status(e,s))+e.q.map((q,i)=>'<fieldset><legend>'+esc(q.text)+'</legend>'+esc(q.options.length?q.options[a.answers[i]]:a.answers[i])+(staff()?q.options.length?'<p>الصواب · '+esc(q.options[q.key])+'</p>':essayGuide(lessons().find(l=>l.id===e.lesson),q.text,a.answers[i])+'<label><input type="checkbox" name="correct" value="'+i+'" '+(a.correct?.includes(i)?'checked':'')+'>إجابة صحيحة</label>':'')+'</fieldset>').join('')+(staff()&&!e.readOnly?'<label>تعليق للطالب<textarea name="feedback" maxlength="800">'+esc(a.feedback)+'</textarea></label>'+submit('اعتماد التصحيح'):'<p>'+esc(a.feedback)+'</p>')+'</form>')
}
async function confirmExpiry(form,id){
 await saving
 if(form!==$('#solve'))return
 try{
  const next=await call({op:'state'})
  if(form!==$('#solve'))return
  if(next.login){dlg.close();db=next;render();return}
  if(next.students[0]?.work[id]?.end){
   db=next;if(db.serverNow)clockSkew=db.serverNow-Date.now();dlg.close();dlg.innerHTML='';render();receipt(id);return
  }
 }catch{}
 if(form!==$('#solve'))return
 $('#saveState').textContent='لم يصل تأكيد التسليم بعد. سنعيد التحقق تلقائيًا.'
 setTimeout(()=>confirmExpiry(form,id),4000)
}
function receipt(id){
 const a=pupils()[0]?.work[id]
 if(!a?.end)return
 pendingDraft(()=>sessionStorage,pupils()[0].id,test(id),a).remove()
 modal(a.auto?'تم تسليم آخر إجابات محفوظة تلقائيًا':'تم تسليم الامتحان',row(esc(test(id).title),tag(date(a.end)))+
 '<p>الإجابات المسجّلة · '+a.answers.filter(v=>v!==null&&String(v).trim()).length+' من '+a.answers.length+'</p>'+btn('مراجعة الإجابات','review',id))
}
function question(written){
 $('#questions').insertAdjacentHTML('beforeend','<fieldset><legend>'+(written?'مقالي':'اختيار من متعدد')+'</legend><textarea placeholder="نص السؤال" required maxlength="600"></textarea>'+(written?'':[1,2,3,4].map(i=>'<input required placeholder="الاختيار '+i+'">').join('')+'الإجابة الصحيحة <select>'+options([1,2,3,4],0)+'</select>')+btn('حذف السؤال','remove')+'</fieldset>')
 const field=$('#questions').lastElementChild
 const enable=document.createElement('button')
 enable.type='button';enable.className='addClip';enable.textContent='＋ صوت للسؤال'
 field.append(enable)
 enable.onclick=()=>{
  const area=document.createElement('div')
  area.className='questionVoice'
  enable.replaceWith(area)
  studio(area,previewAudio)
 }
}
function solve(id){
 exam=id;let e=test(id),end=pupils()[0].work[id].start+60000*e.minutes
 const student=pupils()[0],attempt=student.work[id]
 const seed=attempt.variant?id+':'+attempt.variant:''
 const cache=pendingDraft(()=>sessionStorage,student.id,e,attempt)
 const restored=cache.restore(db.serverNow||Date.now(),()=>confirm('تختلف نسخة الخادم عن المسودة على جهازك. لاستعادة مسودة هذا التبويب اختر موافق، ولاستخدام نسخة الخادم اختر إلغاء.'))
 modal(e.title+(attempt.variant?' · نموذج '+attempt.variant:''),'<form id="solve"><strong id="clock"></strong><div id="saveState" role="status"></div>'+(demo||pupils()[0].exceptions?.[id]==='yes'?'':cameraPanel(true))+order(e.q,seed).map(({item:q,index:i})=>'<fieldset data-index="'+i+'"><legend>'+esc(q.text)+'</legend>'+(q.options.length?order(q.options,seed?seed+':'+i:'').map(({item:v,index:j})=>'<label><input required type="radio" name="a'+i+'" value="'+j+'">'+esc(v)+'</label>').join(''):'<textarea required maxlength="1200" name="a'+i+'"></textarea>')+'</fieldset>').join('')+submit('تسليم نهائي')+'</form>')
 let draft=restored||attempt.draft;draft?.forEach((v,i)=>{if(v!==null)$('#solve').elements.namedItem('a'+i).value=String(v)});const form=$('#solve'),offset=(db.serverNow||Date.now())-Date.now()
 function addPlayer(host,index){
  const block=document.createElement('div')
  block.innerHTML='<strong>مقطع الاستماع</strong><audio controls hidden></audio><button type="button">تحميل المقطع</button>'
  if(host){
   host.querySelector('legend').after(block)
   block.querySelector('strong').textContent='صوت السؤال'
  }else form.querySelector('#saveState').after(block)
  const load=block.querySelector('button')
  load.onclick=async()=>{
   load.disabled=true
   try{
    const voice=await call({op:'audio',exam:id,index})
    if(!form.isConnected||!voice.data)throw Error()
    previewAudio(block.querySelector('audio'),new Blob([Uint8Array.from(atob(voice.data),c=>c.charCodeAt(0))],{type:'audio/mpeg'}))
    load.remove()
   }catch{load.textContent='تعذّر تحميل المقطع · أعد المحاولة';load.disabled=false}
  }
  if(!host)load.click()
 }
 if(e.audio&&(!e.slices||e.slices[0]))addPlayer()
 for(const field of form.querySelectorAll('fieldset[data-index]')){
  const i=Number(field.dataset.index)
  if(e.slices?.[i+1])addPlayer(field,i)
 }
 form.addEventListener('play',event=>{
  for(const a of form.querySelectorAll('audio'))if(a!==event.target)a.pause()
 },true)
 form.cache=cache
 if(restored){queueSave();$('#saveState').textContent='استُعيدت مسودة هذا التبويب · جارٍ المزامنة'}
 else if(draft)$('#saveState').textContent='استُعيدت آخر إجابات محفوظة على الخادم'
 let warned=0
 let tick=()=>{
 if(!dlg.open||form!==$('#solve'))return
 let n=Math.ceil((end-Date.now()-offset)/1000)
 const warning=n<=60?2:n<=300&&e.minutes>5?1:0
 if(n>0&&warning>warned){warned=warning;notify(warning===2?'باقي دقيقة أو أقل · راجع الإجابات':'باقي خمس دقائق')}
 $('#clock').textContent=n>0?'الوقت المتبقي '+Math.floor(n/60)+' د '+n%60+' ث':'انتهى الوقت';if(n>0)setTimeout(tick,1000);else {clearTimeout(draftTimeout);stopVideo()
 for(const el of form.elements)el.disabled=true
 $('#saveState').textContent='انتهى الوقت · جارٍ التحقق من تسليم آخر مسودة محفوظة'
 confirmExpiry(form,id)}};tick()
}
async function update(b,resume){
 const first=!db||db.login||b.op==='login'||b.context
 // Both reads use the existing session. Never prefetch during a new login.
 const menuRead=resume?.liveAccount&&!demo?call({op:'myMenu',context:resume.context}).catch(()=>null):null
 let next=await call({g,...b})
 if(live)stopVideo();db=next;if(db.serverNow)clockSkew=db.serverNow-Date.now();dlg.close();dlg.innerHTML=''
 if(db.login||b.op==='login'){page=db.isAdmin&&!db.facultyActive&&!demo?14:0;weekOffset=0;allGroups=true;month=day().slice(0,7);dt=day();g=staff()||db.login||db.guardian||db.independent?6:db.students[0].g;chosenChild=''}
 if(resume&&!db.login)programRoute=resume.programRoute||''
 if(db.independent){g=6;page=0;render();return}
 if(resume&&!db.login){
  page=visible(resume.page)?resume.page:0
  g=db.guardian?6:db.levels.includes(resume.g)?resume.g:db.levels[0]??6
  batchId=db.groups?.some(x=>x.g===g&&x.id===resume.batch)?resume.batch:''
  chosenChild=db.children?.some(x=>x.id===resume.child)?resume.child:''
  manualTerm=[1,2].includes(resume.term)?resume.term:0
  if(/^20[0-9]{2}-(0[1-9]|1[012])$/.test(resume.month))month=resume.month
  if(Number.isInteger(resume.week))weekOffset=resume.week
 }
 if((b.op==='login'||resume)&&!db.login){
  personal={}
  lastVisited=null
  if(!demo){
   const binding=pageBinding
   try{
    const result=await (menuRead||call({op:'myMenu'}))
    if(!result)throw Error()
    if(result.login){db={login:true};render();return}
    if(pageBinding!==binding)return
    personal=result.menu||{}
   }catch{if(pageBinding!==binding)return;notify('تعذر تحميل تخصيص القائمة')}
  }
 }
 if(first)latestSeq=db.inbox?.[0]?.seq||0
 render()
 if(!db.login&&first&&supportsPush()&&Notification.permission==='granted')deviceToggle(false,true).catch(()=>{})
 if(!db.login&&first&&location.search==='?inbox=1'){window.history.replaceState(null,'','/');openInbox().catch(error)}
 if(!db.login&&!first)signalNew()
 if(db.activation)modal('رابط تفعيل خاص',(db.delivery===true?'<p>قبل Gmail الرسالة للإرسال.</p>':db.delivery===false?'<p>تم إنشاء الحساب وتعذر تأكيد الإرسال. راجع البريد قبل المشاركة يدويًا.</p>':'')+'<p>اسم الدخول · '+esc(b.username)+' · صالح مرة واحدة لمدة ٣٠ دقيقة. انسخه لصاحب الحساب بعد التحقق من هويته. إذا انتهت المدة عيّن كلمة مرور من إدارة الحسابات.</p><input readonly dir="ltr" id="inviteUrl" value="'+esc(location.origin+'/activate.html#'+db.activation)+'">')
 else if(db.code)modal(b.op==='guardian'?'كلمة مرور ولي الأمر':['faculty','instructor'].includes(b.op)?'كلمة مرور المعلم':b.op==='assistant'?'كلمة مرور المساعد':'كلمة مرور الطالب','اسم الدخول · '+esc(b.op==='faculty'?'Fathalla Omar':b.username||student(b.id)?.username||'')+'<br>انسخه الآن وسلمه لصاحب الحساب فقط. الرمز السابق لم يعد صالحًا.<input readonly dir="ltr" value="'+esc(db.code)+'">')
 else if(b.op==='password'&&db.login)notify('تم تغيير كلمة المرور. سجّل الدخول بالكلمة الجديدة.')
 else if(!db.login&& !['login','state','start'].includes(b.op))notify('تم الحفظ')
 delete db.activation
 delete db.code
}
function error(e){
 const message=e.name==='TimeoutError'?'استغرق الاتصال وقتًا طويلًا. تحقق من الإنترنت ثم حاول مجددًا.':e.message==='Failed to fetch'?'تعذر الاتصال بالخادم. حاول مجددًا.':e.message
 const target=dlg.open?dlg.querySelector('.error'):$('#loginError')
 if(target)target.textContent=message;else notify(message)
}
function handleHelpRoute(){
 if(dlg.open){window.history.replaceState(null,'',location.pathname+location.search);return}
 const target=location.hash
 if(target!=='#about'){
  window.history.replaceState(null,'',location.pathname+location.search)
  if(/^#page-\d+$/.test(target)){
   const id=Number(target.slice(6))
   if(visible(id))page=id
  }
 }
 render()
 window.scrollTo(0,0)
}
window.addEventListener('hashchange',handleHelpRoute)
document.addEventListener('pointerdown',ev=>{
 const menu=app.querySelector('.pageMenu[open]')
 if(menu&&!menu.contains(ev.target))menu.open=false
})
document.onclick=async ev=>{
 if(ev.target.closest('a.quickHelp')){
  ev.preventDefault()
  $('#publicContacts').focus({preventScroll:true})
  $('#publicContacts').scrollIntoView({block:'start'})
  return
 }
 let b=ev.target.closest('[data-op]');if(!b)return
 let {op,id}=b.dataset;b.disabled=true
 try{switch(op){
 case 'shareOpen':case 'reviseOpen':{
  const [type,key]=id.split(':')
  const item=db[type==='bank'?'bank':type+'s'].find(x=>x.id===key)
  if(!item)break
  const share=op==='shareOpen'
  modal(item.title||item.text||item.name,'<form id="'+(share?'shareItem':'reviseItem')+'"><input type="hidden" name="type" value="'+type+'"><input type="hidden" name="item" value="'+key+'"><input type="hidden" name="g" value="'+item.g+'">'+(share?accessForm(type,item):'<label>العنوان<input required name="title" value="'+esc(item.title)+'"></label>'+(type==='lesson'?'<label>النص<textarea required name="text">'+esc(item.text)+'</textarea></label>':''))+'<button class="primary">حفظ</button></form>')
  break
 }
 case 'officeOpen':{
  if(db.isAdmin&&!demo){
   const people=[...db.teachers.map(t=>['F:'+t.id,t.name]),...db.members.flatMap(a=>a.links.map(l=>['A:'+a.id+':'+l.lead,a.username+' · '+(db.teachers.find(t=>t.id===l.lead)?.name||'')]))]
   if(!people.length){modal('صلاحيات الإدارة','<p>أضف معلّمًا أولًا ثم اختر تكليفًا لتحديد صلاحياته.</p>');break}
   modal('صلاحيات الإدارة','<form id="officePolicy"><label>الحساب والتكليف<select name="target">'+people.map(([k,label])=>'<option value="'+esc(k)+'">'+esc(label)+'</option>').join('')+'</select></label><p id="policyHint"></p>'+[['fees','التحصيل والخصومات'],['accounts','حسابات الطلاب'],['settings','عنوان المنصة العام']].map(([k,label])=>'<label>'+label+'<select required name="'+k+'"><option value="" disabled>حدّد الصلاحية</option><option value="0">غير متاح</option><option value="1">عرض فقط</option><option value="2">عرض وتعديل</option></select></label>').join('')+'<small>الاختيارات الثلاثة تُحفظ معًا وتسبق الإعدادات القديمة. تعديل الحسابات يسمح بإنشاء طالب وتغيير اسمه وتعطيله. إدارة الفريق والأجور وإقفال الشهر وروابط الدفع للأدمن فقط.</small>'+submit('حفظ الصلاحيات')+'</form>')
   const form=$('#officePolicy'),pick=form.elements.target
   pick.onchange=()=>{
    const saved=db.office[pick.value]
    $('#policyHint').textContent=saved?'الصلاحيات المحفوظة':'حاليًا تطبق صلاحيات الدور القديمة. حدّد الخيارات الثلاثة قبل الحفظ.'
    for(const k of ['fees','accounts','settings'])form.elements[k].value=String(saved?.[k]??'')
   }
   pick.onchange()
  }else if(db.office?.settings){
   modal('إعدادات النشر','<form id="officeSettings"><label>العنوان العام<input name="headline" maxlength="100" required value="'+esc(db.contacts.headline)+'" '+(db.office.settings===2?'':'readonly')+'></label>'+(db.office.settings===2?submit('حفظ العنوان'):'عرض فقط')+'</form>')
  }
  break
 }
 case 'askBayan':{
  const session=db
  const {helpChat}=await import('./features/help/chat.js')
  if(db===session&&!db.login&&!dlg.open)helpChat(modal,db,can,page,dlg,i=>{if(visible(i)){page=i;render();window.scrollTo(0,0)}})
  break
 }
 case 'identity':if(db.isAdmin&&!demo)identityEditor(publicInfo?.identity,modal,async identity=>{
  const binding=pageBinding
  const result=await call({op:'identity',identity})
  if(!result.contacts||binding!==pageBinding)throw Error('تعذر الحفظ')
  publicInfo=db.contacts=result.contacts
  dlg.close();render();notify('تم حفظ هوية المنصة')
 });break
 case 'finance':if(db.isAdmin&&!demo)await (await import('./finance.js')).financePanel(month,call,modal);break
 case 'schoolPayroll':if(db.isAdmin&&!demo)await payrollPanel(month,call,modal);break
 case 'hideHistory':localStorage.setItem('bayan.hideHistory','1');render();break
 case 'showHistory':localStorage.removeItem('bayan.hideHistory');render();break
 case 'programs':programRoute='home';render();window.scrollTo(0,0);break
 case 'schoolHome':page=0;programRoute='';render();window.scrollTo(0,0);break
 case 'schoolBack':programRoute='';render();window.scrollTo(0,0);break
 case 'quickMenu':openShortcuts();break
 case 'adaptive':adaptive(modal,Math.min(2,Math.floor(g/4)));break
 case 'invite':{
  const {invite}=await call({op})
  if(invite)modal('دعوة صديق','<p>شارك الكود مع صديقك ليكتبه عند الحجز. الإدارة تراجع الاستحقاق قبل أي خصم.</p><h2 dir="ltr">'+esc(invite)+'</h2>')
  break
 }
 case 'passQR':{
  const {image}=await call({op})
  if(image)modal('بطاقة حضور مؤقتة','<img class="qrCard" alt="رمز الحضور" src="'+esc(image)+'"><p>اعرض الرمز للمعلم خلال دقيقتين. افتح البطاقة مجددًا للتجديد.</p>')
  break
 }
 case 'scanQR':await scan(modal,call,batchId,g);break
 case 'loadRequests':await syncRequests();break
 case 'theme':chooseMode(modal);break
 case 'mode':applyMode(id);chooseMode(modal);break
 case 'installApp':await installApp(modal);break
 case 'bookSeat':{
  const teachers=await getCourses()
  if(db.login&&!dlg.open)booking(teachers,grades,modal)
  break}
 case 'awards':if(db.teacher)modal('شهادات تقدير · '+grades[g],certificatePicker(pupils()));break
 case 'selectAwards':document.querySelectorAll('#certificates [name=award]').forEach(x=>x.checked=true);break
 case 'retryContacts':await readDirectory();break
 case 'health':{
  const ms=await readDirectory()
  if($('#healthStatus'))$('#healthStatus').textContent='نجحت القراءة خلال '+ms+' مللي ثانية · '+new Date().toLocaleTimeString('ar-EG')
  break}
 case 'shareSchool':{
  const url=['localhost','127.0.0.1'].includes(location.hostname)?'https://bayan-arabic-school.vercel.app/':location.origin+'/'
  if(navigator.share)await navigator.share({title:'بيان',text:publicInfo.headline,url})
  else {await navigator.clipboard.writeText(url);notify('تم نسخ رابط المنصة')}
  break}
 case 'transfer':modal('الدفع عبر إنستا باي',transferInfo(publicInfo));break
 case 'copyPayment':await navigator.clipboard.writeText(publicInfo.payment);b.textContent='تم نسخ الرقم';break
 case 'familyTickets':page=page===20?0:20;render();break
 case 'replyTicket':modal('الرد على الشكوى','<form id="resolve"><input type="hidden" name="ticket" value="'+esc(id)+'"><label>الرد لصاحب الشكوى<textarea required maxlength="1500" name="answer"></textarea></label>'+submit('إرسال الرد وإغلاق الشكوى')+'</form>');break
 case 'mfaSetup':case 'mfaOff':case 'revokeAdmin':adminConfirm(op);break
 case 'child':chosenChild=id;await update({op:'state'});break
 case 'progress':progressReport(id);break
 case 'guardian':guardianForm(id);break
 case 'familyLink':linkForm();break
 case 'approveFamily':case 'denyFamily':{
 const r=db.familyAccess.requests.find(x=>x.id===id)
 if(confirm((op==='approveFamily'?'تأكيد ربط ':'رفض ربط ')+student(r.student).name+' بحساب '+r.login+'؟'))await update({op,id:r.student,request:id})
 break}
 case 'term':manualTerm=+id;render();break
 case 'resource':if(db.isAdmin)materialForm(modal,g,manualTerm||currentTerm(),id);break
 case 'downloadMaterial':await downloadMaterial(db.resources.find(x=>x.id===id),call,notify);break
 case 'dropResource':if(confirm('إزالة المادة من المكتبة؟'))await update({op,item:id});break
 case 'newQuestion':newQuestion();break
 case 'archiveQuestion':await update({op,item:id});break
 case 'voiceDesk':{
  if(!can('lesson'))break
  modal('استوديو نُطق','<section id="voiceDesk"></section>')
  studio($('#voiceDesk'),previewAudio)
  const library=[...lessons().map(l=>[l,'lesson']),...(db.tasks||[]).filter(scoped).map(t=>[t,'task']),...(can('grade')?exams().map(e=>[e,'exam']):[])]
  const tracks=[]
  for(const [item,type] of library){
   if(!item.audio)continue
   const title=({lesson:'درس',task:'واجب',exam:'امتحان'})[type]+' · '+item.title
   if(!item.slices||item.slices[0])tracks.push({item,type,title})
   item.slices?.slice(1).forEach((span,index)=>{if(span)tracks.push({item,type,title:title+' · سؤال '+(index+1),index})})
  }
  if(tracks.length){
   const shelf=document.createElement('details')
   shelf.innerHTML='<summary>مكتبة تسجيلات الصف · '+tracks.length+'</summary><select aria-label="تسجيلات الصف"></select><button type="button">فتح التسجيل</button><audio controls hidden></audio><a hidden download="bayan.mp3">تنزيل التسجيل</a><small role="status"></small>'
   $('#voiceDesk').append(shelf)
   const select=shelf.querySelector('select'),player=shelf.querySelector('audio'),download=shelf.querySelector('a'),button=shelf.querySelector('button')
   select.append(...tracks.map(({title},i)=>new Option(title,i)))
   select.onchange=()=>{previewAudio(player,null);download.hidden=true}
   button.onclick=async()=>{
    const {item,type,index}=tracks[select.value]
    button.disabled=select.disabled=true
    shelf.querySelector('small').textContent=''
    try{
     const voice=await call({op:'audio',[type]:item.id,index})
     if(!shelf.isConnected)return
     previewAudio(player,new Blob([Uint8Array.from(atob(voice.data),c=>c.charCodeAt(0))],{type:'audio/mpeg'}))
     download.href=player.src;download.hidden=false
    }catch{shelf.querySelector('small').textContent='تعذّر فتح التسجيل.'}
    finally{button.disabled=select.disabled=false}
   }
  }
  break
 }
 case 'practice':{
  const lesson=lessons().find(l=>l.id===id)
  if(!staff()&&lesson&&canStudy())practice(modal,lesson,update)
  break
 }
 case 'extract':extract(id);break
 case 'channels':if(!demo)await (await import('./automation.js')).channels(call,modal);break
 case 'automation':if(db.isAdmin&&!demo)await (await import('./automation.js')).panel(call,modal,db.security.enabled);break
 case 'endSession':if(db.isAdmin&&confirm('إنهاء هذه الجلسة؟')){await call({op,expires:Number(id)});await update({op:'state'})}break
 case 'desk':if(!demo)await (await import('./desk.js')).openDesk({db,call,modal,child:chosenChild});break
 case 'voiceCheck':{
  if(!canStudy())break
  const original=db
  const {voiceCheck}=await import('./features/study/voice-check.js')
  const valid=()=>db===original&&canStudy()
  if(valid())voiceCheck(modal,valid)
  break
 }
 case 'arabicTalk':{
  if(!canStudy())break
  const {arabicTalk}=await import('./features/study/arabic.js')
  if(canStudy()){
   const original=db,grade=g,group=batchId
   arabicTalk(modal,lessons().filter(scoped),()=>db===original&&grade===g&&group===batchId&&canStudy(),{
    grade:g,term:manualTerm||currentTerm(),call,resources:(db.resources||[]).filter(x=>x.g===g&&x.file?.ext==='pdf')
   })
  }
  break
 }
 case 'tutor':{
  const lesson=lessons().find(l=>l.id===id)
  if(!lesson||!canStudy())break
  if(!lesson.pdf){
   const {tutor}=await import('./features/study/tutor.js')
   tutor(modal,lesson,{pages:1,total:1,sources:[{page:1,text:lesson.text}]})
   break
  }
  const original=db
  const file=await call({op:'pdf',lesson:id})
  const {lessonText}=await import('./features/study/lesson-text.js')
  const {tutor}=await import('./features/study/tutor.js')
  const parsed=await lessonText(file.data).catch(()=>{throw Error('تعذّرت القراءة. تأكد من وضوح الصور واتصال الإنترنت لتحميل أداة القراءة أول مرة.')})
  if(original!==db||!canStudy())break
  tutor(modal,lesson,parsed,can('grade')?items=>{
   examForm(id)
   $('#exam [name=title]').value=lesson.title
   $('#questions').innerHTML=''
   for(const x of items){
    question(!x.options)
    const field=$('#questions').lastElementChild
    if(x.options){
     field.querySelectorAll('input').forEach((el,i)=>el.value=x.options[i])
     field.querySelector('select').value=String(x.correct)
    }
    field.querySelector('textarea').value=x.prompt
    field.querySelector('legend').textContent=x.level+' · ص '+x.page
   }
  }:null)
  break}
 case 'pdfQuestions':{
  const file=await call({op:'pdf',lesson:id})
  if(!file.data)throw Error('تعذّر تحميل الملف')
  const {lessonText}=await import('./features/study/lesson-text.js')
  const parsed=await lessonText(file.data).catch(()=>{throw Error('تعذّرت قراءة النص. استخدم ملفًا نصيًا غير مشفر أو أضف شرح الدرس يدويًا.')})
  if(parsed.scanFailed)alert('تعذرت قراءة بعض الصور. راجع المسودة مع صفحات الملف قبل الاعتماد.')
  suggestBank(id,parsed)
  break}
 case 'suggestBank':suggestBank(id);break
 case 'bankExam':bankPick();break
 case 'sample':{
 const all=[...document.querySelectorAll('#pick .bankLine:not([hidden]) input')]
 const n=Number($('#randomCount').value)
 if(!Number.isInteger(n)||n<1||n>50||n>all.length)throw Error('اختر عددًا من ١ إلى '+Math.min(all.length,50))
 all.forEach(x=>x.checked=false)
 for(let i=0;i<n;i++)all.splice(Math.floor(Math.random()*all.length),1)[0].checked=true
 break}
 case 'device':await deviceToggle(deviceActive);await openInbox();break
 case 'mute':if(localStorage.getItem('bayan-muted'))localStorage.removeItem('bayan-muted');else localStorage.setItem('bayan-muted','1');await openInbox();break
 case 'inbox':await openInbox();break
 case 'seen':await openInbox(id);break
 case 'dismissNotice':await openInbox(id,'remove');break
 case 'unreadOne':await openInbox(id,'unread');break
 case 'readOne':await openInbox(id,true);break
 case 'share':await beginCamera();break
 case 'ask':await call({op:'askPause',exam});$('#notice').textContent='تم إرسال الطلب. اضغط تحقق لمراجعة الرد.';break
 case 'check':await checkPermit();break
 case 'permit':case 'deny':await update({op:'permit',accept:op==='permit',exam,id});monitor(exam);break
 case 'watch':await watch(id);break
 case 'stopVideo':pauseExam();break

 case 'dismiss':if($('#solve'))persistDraft();stopVideo();dlg.close();dlg.innerHTML='';break
 case 'changeName':changeLoginRole($('#login [name=role]').value,!!trialRole);break
 case 'logout':{
 const binding=pageBinding
 forgetRoute()
 try{for(const key of Object.keys(sessionStorage))if(key.startsWith('bayan.pending.'))sessionStorage.removeItem(key)}catch{}
 if(demo)clearTrial()
 stopVideo()
 manualTerm=0;pageBinding='';batchId='';chosenChild='';profile=null;exam=null;latestSeq=0
 dlg.close();dlg.replaceChildren();db={login:true};user=null
 if(supportsPush()&&Notification.permission==='granted')navigator.serviceWorker.getRegistration().then(reg=>reg?.pushManager.getSubscription()).then(sub=>sub?.unsubscribe()).catch(()=>{})
 if(binding)await confirmExit(binding)
 else render()
 break}
 case 'openLesson':{
  const lesson=lessons().find(x=>String(x.id)===id)
  if(!lesson||!visible(lesson.review?7:4))break
  page=lesson.review?7:4;render()
  const target=Array.from(app.querySelectorAll('.lessonItem')).find(x=>x.dataset.lesson===id)
  if(target){
   const full=target.querySelector('.lessonFull')
   if(full)full.open=true
   target.focus({preventScroll:true});target.scrollIntoView({block:'start'})
  }
  break
 }
 case 'nav':if(!visible(+id))break;page=+id;render();window.scrollTo(0,0);break
 case 'refresh':await update({op:'state'});break
 case 'instructor':teacherForm(id);break
 case 'assign':assignmentForm(id);break
 case 'suspend':if(confirm('إيقاف مهام المساعد معك فقط؟'))await update({op:'assign',member:id,levels:[]});break
 case 'member':memberForm(id);break
 case 'summary':modal('ملخص المذاكرة · '+grades[g],study());break

 case 'approveSeat':{
  if(!db.isAdmin)break
  modal('تسجيل · '+grades[Number(b.dataset.grade)],'<form id="account"><input type="hidden" name="leadId" value="'+esc(id)+'"><input type="hidden" name="g" value="'+b.dataset.grade+'"><p>'+esc(b.dataset.name)+' · سيتم ربط الحساب بالحجز المؤكد دون تحصيل أي مبلغ.</p><label>اسم المستخدم<input required minlength="3" maxlength="48" name="username" autocomplete="off"></label><label>الشهرية بالجنيه<input required type="number" min="0" max="100000" name="fee"></label>'+customField(true)+'<label><input type="checkbox" name="activateLink"> رابط تفعيل بدل كلمة المرور العشوائية عند ترك الحقل فارغًا</label>'+(b.dataset.email?'<label><input type="checkbox" name="sendInvite"> تحققت من ملكية البريد وأريد إرسال رابط التفعيل إلى <bdi>'+esc(b.dataset.email)+'</bdi></label>':'')+submit('اعتماد وإنشاء الحساب')+'</form>')
  break
 }
 case 'forms':await openForms(g,grades[g],modal);break
 case 'account':modal('حساب طالب جديد · '+grades[g],'<form id="account"><label>اسم الطالب<input required name="name"></label><label>اسم المستخدم الذي اختاره الطالب<input name="username" required minlength="3" maxlength="48" autocomplete="off"></label><label>الشهرية بالجنيه<input type="number" name="fee" min="0" max="100000" required></label>'+(db.assistant?'':customField(true))+submit('إنشاء حساب الطالب')+'</form>');break

 case 'edit':{let p=student(id);modal('تعديل الحساب','<form id="edit"><label>اسم الطالب<input name="name" value="'+esc(p.name)+'" required></label><label>اسم المستخدم<input name="username" required minlength="3" value="'+esc(p.username)+'"></label><label><input type="checkbox" name="disabled" '+(p.disabled?'checked':'')+'>إيقاف الدخول مع الاحتفاظ بالسجل</label>'+submit('حفظ')+'</form>');break}
 case 'add':modal('إضافة طلاب','<form id="add"><label>كل اسم في سطر مستقل<textarea required name="names"></textarea></label><label>الشهرية بالجنيه لكل طالب<input name="fee" required min="0" max="100000" type="number"></label>'+submit('إضافة للصف')+'</form>');break
 case 'lesson':modal(page===7?'مراجعة جديدة':'درس جديد','<form id="lesson"><label>الفرع وعنوان الدرس<input name="title" required></label><label>ملف PDF حتى ٣ ميجابايت<input type="file" name="file" accept="application/pdf"></label><label>رابط خارجي اختياري<input name="url" type="url" placeholder="https://"></label><label>التعليمات والشرح والتمارين<textarea name="text" maxlength="6000" required></textarea></label>'+submit(batchId?'نشر للمجموعة':'نشر للصف')+'</form>');break
 case 'group':batchId='';g=+id;page=0;render();break
 case 'task':modal('واجب جديد','<form id="task"><label>العنوان<input name="title" required></label><label>المطلوب<textarea name="text" required></textarea></label><label>آخر موعد بتوقيت جهازك<input name="deadline" type="datetime-local" required></label><label>مرفق اختياري PDF<input type="file" accept="application/pdf" name="file"></label>'+submit('نشر الواجب')+'</form>');break
 case 'upload':modal('رفع الواجب','<form id="upload"><input type="hidden" name="task" value="'+id+'"><label>ارفع ملف PDF حتى ٣ ميجابايت<input name="file" type="file" accept="application/pdf" required></label>'+submit('تسليم نهائي')+'</form>');break
 case 'papers':await update({op:'state'});papers(id);break
 case 'listenTask':case 'listen':{
  const task=op==='listenTask'
  const lesson=(task?db.tasks:lessons()).find(x=>x.id===id&&x.audio)
  if(!lesson)break
  const original=db,voice=await call({op:'audio',[task?'task':'lesson']:id})
  if(original!==db||!voice.data)break
  modal(lesson.title,'<div class="listening"><audio controls aria-label="القراءة الصوتية"></audio><div class="actions"><label>السرعة<select id="readSpeed"><option value="0.8">ببطء</option><option value="1" selected>عادية</option><option value="1.2">أسرع</option></select></label><label><input type="checkbox" id="readAgain"> تكرار</label></div><p class="paper">'+esc(lesson.text)+'</p></div>')
  const player=dlg.querySelector('audio')
  previewAudio(player,new Blob([Uint8Array.from(atob(voice.data),c=>c.charCodeAt(0))],{type:'audio/mpeg'}))
  $('#readSpeed').onchange=e=>player.playbackRate=Number(e.target.value)
  $('#readAgain').onchange=e=>player.loop=e.target.checked
  player.play().catch(()=>{})
  break
 }
 case 'pdf':case 'paper':{let [task,owner]=id.split(':');let file=await call(op==='pdf'?{op:'pdf',lesson:id}:{op:'pdf',task,id:owner});if(!file.data)throw Error('تعذر تحميل الملف');let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(file.data),c=>c.charCodeAt(0))],{type:'application/pdf'}));link.download='Bayan.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);break}
 case 'moveSlot':moveDialog(id);break
 case 'slot':newSlot();break
 case 'cancel':if(confirm('إلغاء هذا الموعد؟'))await update({op,slot:id,g:db.slots.find(x=>x.id===id).g});break
 case 'weekToday':weekOffset=0;render();break
 case 'week':weekOffset+=Number(id);render();break
 case 'toggle':allGroups=!allGroups;render();break
 case 'all':document.querySelectorAll('#roll select').forEach(x=>x.value='حاضر');break
 case 'profile':showProfile(id);break
 case 'autoGroups':
  if(db.teacher)groupDialog({modal,ownerSelect,db,grade:g,save:async request=>{
   await update(request)
   if(!db.login)notify('تم إنشاء المجموعات. راجع مواعيدها وشهريتها.')
  }})
  break
 case 'cohort':cohortForm(id);break
 case 'ledger':historyMoney(id);break
 case 'expense':case 'discount':case 'installment':moneyForm(op,id);break
 case 'statement':statement();break
 case 'reverseExpense':if(confirm('عكس هذا المصروف مع إبقاء سجله؟')){await update({op,original:id});if(db.isAdmin)statement()}break
 case 'annual':annual();break
 case 'csv':exportFees();break
 case 'voucher':voucher(...id.split(':'));break
 case 'cancelPayment':{
 const [studentId,original]=id.split(':')
 if(confirm('عكس القيد مع الاحتفاظ بسجله؟')){await update({op,id:studentId,original,batch:batchId,month,ref:crypto.randomUUID()});if(!db.login)historyMoney(studentId)}
 break}
 case 'print':window.print();break
 case 'code':if(db.isAdmin||db.faculty&&db.accounts){modal('تعيين كلمة مرور الطالب','<form id="code"><input type="hidden" name="id" value="'+esc(id)+'"><p>'+esc(student(id).name)+' · سيتم إنهاء الجلسات السابقة</p>'+customField(true)+submit('تعيين كلمة المرور')+'</form>');break}if(confirm('إلغاء رمز الدخول السابق وإصدار رمز جديد؟'))await update({op,id});break
 case 'exam':examForm(id);break
 case 'comprehensive':examForm('','comprehensive');break
 case 'choice':case 'written':question(op==='written');break
 case 'remove':b.closest('fieldset').remove();break
 case 'close':await update({op,exam:id});break
 case 'monitor':await update({op:'state'});monitor(id);break
 case 'mark':profile=id;review(exam);break
 case 'review':review(id);break
 case 'start':{
 const e=test(id),now=Date.now()+clockSkew
 if(!pupils()[0].work[id]&&(now<e.opens||e.lastEntry&&now>=e.lastEntry))throw Error(now<e.opens?'يفتح الامتحان '+date(e.opens):'انتهى وقت الدخول')
 exam=id;if(demo||pupils()[0].exceptions?.[id]==='yes'||pupils()[0].work[id]?.end){await launchExam()}else gate();break}
 }}catch(e){error(e)}finally{b.disabled=false}
}
document.onchange=ev=>{let {id,value}=ev.target
 if(ev.target.matches('#login [name=role]')){changeLoginRole(value);return}
 if(id==='questionType'){$('#questions').innerHTML='';question(value==='essay');$('#questions [data-op=remove]').remove();return}
 if(ev.target.closest('#pick')||id==='bankLevel'||id==='bankTerm'){if($('#pick'))filterPick();else filterBank();return}
 if(id==='batchPicker'){batchId=value;render();return}if(id==='activeTeacher'){batchId='';page=0;ev.target.disabled=true;update({op:'state',context:value}).catch(e=>{error(e);render()});return}if(!value)return;if(id==='grade')g=+value;else if(id==='month')month=value;else if(id==='dt')dt=value;else return;render()}
document.oninput=ev=>{
 if(['findLesson','lessonType'].includes(ev.target.id))return filterLessons()
 if(ev.target.id==='findChild')for(const l of document.querySelectorAll('.relations label'))l.hidden=!l.textContent.toLowerCase().includes(ev.target.value.toLowerCase())
 if(ev.target.id==='bankQuery')$('#pick')?filterPick():filterBank()
 if(ev.target.closest('#solve'))queueSave();if(ev.target.id==='search')document.querySelectorAll('.line').forEach(x=>x.hidden=!x.textContent.toLowerCase().includes(ev.target.value.trim().toLowerCase()))}
document.onsubmit=async ev=>{
 ev.preventDefault();let f=ev.target,data=new FormData(f),b=Object.fromEntries(data),op=f.getAttribute('id')||f.className
 let button=ev.submitter,label=button?.textContent;if(button){
 button.disabled=true
 if([...f.querySelectorAll('input[type=file]')].some(x=>x.files?.length))button.textContent='جارٍ تجهيز المرفق وفحصه…'
 }
 const step=op==='login'?readyToLogin(f):'ready'
 if(step==='next')return
 if(step==='invalid'){
  changeLoginRole(b.role)
  $('#loginError').textContent='اكتب اسم المستخدم بنفسك ثم اضغط متابعة.'
  if(button)button.disabled=false
  return
 }
 if(op==='login'&&!trialRole&&b.username?.trim().toLowerCase()==='admin'&&b.code==='0000'){
  if(!['S','P','A'].includes(b.role)){changeLoginRole(b.role);$('#loginError').textContent='المعاينة للطالب والمساعد وولي الأمر فقط';return}
  trialRole=b.role
  changeLoginRole(b.role,true)
  return
 }
 if(op==='login'&&button){button.textContent='جارٍ تسجيل الدخول…';if($('#loginError'))$('#loginError').textContent=''}
 try{
 if(op==='officePolicy'){
  const rights={fees:+b.fees,accounts:+b.accounts,settings:+b.settings}
  const previous=db.office[b.target],levels=['غير متاح','عرض فقط','عرض وتعديل']
  const changes=Object.entries({fees:'التحصيل',accounts:'الحسابات',settings:'عنوان المنصة'})
   .filter(([k])=>previous?.[k]!==rights[k]).map(([k,label])=>label+' · '+(levels[previous?.[k]]??'حسب الدور')+' ← '+levels[rights[k]])
  if(!changes.length)return notify('لم تتغير الصلاحيات')
  if(confirm(['تأكيد تغيير صلاحيات '+f.elements.target.selectedOptions[0].textContent,...changes].join('\n')))await update({op,target:b.target,rights})
  return
 }
 if(op==='officeSettings'){await update({op,headline:b.headline});return}
 if(f.querySelector('.shareOptions'))b.access=accessValue(f)
 if(['shareItem','reviseItem'].includes(op)){await update({...b,g:+b.g,op});notify('تم الحفظ');return}
 if(['mfaSetup','mfaOff','revokeAdmin','mfaConfirm'].includes(op)){await configureAdmin(op,b);return}
 if(op==='requestSeat'){await sendBooking(b,modal);return}
 if(op==='admissionLink'){
  if(confirm('تأكيد تعديل الربط الإحصائي فقط؟ لن تتغيّر الرسوم أو الصلاحيات.')){
   await syncRequests({...b,op});notify('تم تحديث متابعة الطلب')
  }
  return
 }
 if(op==='admissionStatus'){await syncRequests({...b,op,slot:b.slot?Date.parse(b.slot):null});notify('تم تحديث حالة الطلب');return}
 if(op==='certificates'&&db.teacher){
  const selected=new Set(data.getAll('award'))
  modal('معاينة الشهادات',certificateSheets(pupils().filter(p=>selected.has(p.id)),b.reason,grades[g],db.isAdmin?'إدارة بيان':db.instructor))
  return
 }
 if(op==='studySearch'){studySearch(b.query);return}
 if(op==='suggested'){buildFromBank(data);return}
 if(op==='pick'){buildFromBank(data);return}
 if(op==='linkFamily'&&db.faculty&&!confirm('تأكيد الربط بحساب '+b.parentLogin+'؟'))return
 if(op==='guardian')b.children=data.getAll('children')
 if(op==='resource'){await prepareMaterial(b,call);manualTerm=b.term}
 if(op==='bank'){
 const q=f.querySelector('fieldset')
 b.questions=[{text:q.querySelector('textarea').value,options:[...q.querySelectorAll('input')].map(x=>x.value),key:Number(q.querySelector('select')?.value||0),unit:b.unit,level:b.level,term:Number(b.term)}]
 }
 if(['instructor','assistant','assign'].includes(op))b.levels=data.getAll('levels').map(Number)
 if(op==='instructor'){b.listed=data.has('listed');b.billing=data.has('billing');b.accounts=data.has('accounts')}
 if(op==='assistant'){
 b.links=[...f.querySelectorAll('.teacherLink')].filter(el=>el.querySelector('[name=connect]').checked).map(el=>({
 lead:el.dataset.id,
 limit:[...el.querySelectorAll('[name=levels]:checked')].map(x=>+x.value),
 cap:[...el.querySelectorAll('[name=cap]:checked')].map(x=>x.value),
 reset:!!el.querySelector('[name=resetLink]:checked')
 }))
 }
 if(op==='assign')b.permissions=data.getAll('permissions')
 if(['instructor','assistant','guardian'].includes(op)){b.member=b.member||'';b.permissions=data.getAll('permissions');b.disable=button.value==='disable';b.rotate=button?.value==='rotate';if(!b.rotate)delete b.custom;if(b.member&&(b.rotate||b.disable)&&!confirm('سيتم إنهاء جلسات هذا الحساب وإلغاء كلمة مروره السابقة. متابعة؟'))return}
 if(op==='slot'){b.duration=Number(b.duration);b.repeat=Number(b.repeat);weekOffset=Math.floor((Date.parse(b.when.slice(0,10))-weekStart(0))/604800000)}
 if(['lesson','task','exam'].includes(op))await attachVoice(f,b)
 if(op==='task')b.deadline=Date.parse(b.deadline);if(op==='account'){b.fee=+b.fee;if(b.leadId)b.g=Number(b.g)}if(op==='edit'){b.id=profile;b.disabled=!!b.disabled}if(op==='markTask')b.score=+b.score;if(['lesson','task','upload'].includes(op)){let f=b.file;delete b.file
 b.review=page===7;if(f?.size){if(f.size>3000000)throw Error('الحد الأقصى ٣ ميجابايت');b.data=await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(f)})}}
 if(op==='add'){b.names=b.names.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);b.fee=+b.fee}
 if(op==='pay'){b.id=f.dataset.id;b.amount=+b.amount;b.month=month}
 if(op==='roll')b={date:dt,values:b}
 if(op==='cohort'){b.members=data.getAll('members');b.fee=Number(b.fee)}
 if(['installment','discount','expense'].includes(op)){b.amount=Number(b.amount);b.month=month}
 if(batchId&&['installment','discount','roll','exam','lesson','slot','task'].includes(op))b.batch=batchId
 if(op==='note')b.id=profile
 if(op==='exam'){b.opens=b.opens?Date.parse(b.opens):null;b.lastEntry=b.lastEntry?Date.parse(b.lastEntry):null;b.shuffle=data.has('shuffle');b.coverage=data.getAll('coverage');if(b.kind==='comprehensive'&&b.coverage.length<2)throw Error('اختر درسين على الأقل للشامل');if(b.lesson)b.batch=db.lessons.find(x=>x.id===b.lesson)?.batch||batchId;if(b.lesson&&db.isAdmin)b.owner=db.lessons.find(x=>x.id===b.lesson)?.owner||'F';b.minutes=+b.minutes;b.q=[...f.querySelectorAll('fieldset')].map(x=>({text:x.querySelector('textarea').value,options:[...x.querySelectorAll(':scope > input')].map(x=>x.value),key:Number(x.querySelector(':scope > select')?.value||0)}))}
 if(op==='solve'){if(!demo&&!live&&pupils()[0].exceptions?.[exam]!=='yes')throw Error('الكاميرا متوقفة');if(!confirm('تأكيد التسليم؟ لن تستطيع تعديل الإجابات.'))return;clearTimeout(draftTimeout)
 const answers=answersOf(f,test(exam).q)
 f.inert=true
 await persistDraft()
 if(f!==$('#solve')||f.querySelector('fieldset')?.disabled)return
 op='submit';b={exam,answers}}
 if(op==='gradeForm'){op='grade';b={exam,id:profile,feedback:b.feedback,correct:data.getAll('correct').map(Number)}}
 await update({...b,op})
 if(op==='submit'&&!db.login){f.cache.remove();receipt(b.exam)}
 if(!db.login&&['installment','discount'].includes(op))voucher(b.id,b.ref)
 if(!db.login&&op==='expense')statement()
 if(!db.login&&op==='cohort'){batchId=b.batch||db.groups.at(-1).id;render()}
 }catch(e){if(op==='submit'&&$('#solve'))queueSave();if(op==='login'){
  if(e.needsFactor&&f.elements.otp){f.elements.otp.value='';f.elements.otp.focus()}
  else changeLoginRole(b.role,!!trialRole)
 }if(f.id==='resource'&&$('#partStatus'))$('#partStatus').textContent='لم يتم النشر. راجع الرسالة وحاول مجددًا.';error(e)}finally{if(f.id==='solve')f.inert=false;if(button){button.disabled=false;button.textContent=label}}
}
activatePreferences()
db={login:true}
async function boot(){
 let pending
 try{pending=sessionStorage.getItem(pendingExitKey)}catch{}
 if(/^[a-f0-9]{64}$/.test(pending)){forgetRoute();await confirmExit(pending);readDirectory().catch(()=>{});return}
 const route=readRoute()
 if(route){
  pageBinding=route.binding
  try{
   await update({op:'state',context:route.context},route)
   if(!db.login)return
  }catch{
   pageBinding=''
   db={login:true}
   notify('تعذّر استعادة الجلسة. راجع اتصالك ثم سجّل الدخول.')
  }
 }
 render()
 readDirectory().catch(()=>{})
}

let weekOffset=0,allGroups=true
function weekStart(offset){let today=Date.parse(day());return today+(offset*7-(new Date(today).getUTCDay()+1)%7)*86400000}
function slotText(x){return shareButton('slot',x)+'<b>'+esc(x.title)+'</b><br>'+esc(x.subject||'اللغة العربية')+' · '+grades[x.g]+' · '+(x.target?esc(student(x.target)?.name):esc(x.groupTitle||'الصف كله'))+'<br><time>'+x.when.slice(11)+'</time> · '+x.duration+' دقيقة<br>'+esc(x.place)}
function calendar(){
 let start=weekStart(weekOffset),slots=db.slots.filter(x=>batchId?scoped(x):allGroups||x.g===g).sort((a,b)=>a.when.localeCompare(b.when))
 let days=Array.from({length:7},(_,i)=>new Date(start+i*86400000).toISOString().slice(0,10))
 const fmt=new Intl.DateTimeFormat('ar-EG',{timeZone:'UTC',day:'numeric',month:'short'})
 const label=date=>fmt.format(new Date(date))
 const today=day()
 const calendarDays=days.map((date,i)=>{
  const current=date===today
  const bookings=slots.filter(x=>x.when.startsWith(date)).map(x=>'<div class="booking" '+(can('slot')&&!x.readOnly?'draggable="true" data-drag-slot="'+esc(x.id)+'"':'')+'>'+slotText(x)+(can('slot')&&!x.readOnly?btn('نقل','moveSlot',esc(x.id))+btn('إلغاء','cancel',x.id):'')+'</div>').join('')
  return '<div data-drop-day="'+date+'" class="day'+(current?' today" aria-current="date':'')+'"><div class="dayHeading"><b>'+['السبت','الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'][i]+'</b><span>'+label(date)+'</span>'+(current?'<strong>اليوم</strong>':'')+'</div>'+bookings+'</div>'
 }).join('')
 const controls='<div class="weekControls"><div class="actions">'+btn('السابق','week',-1)+(weekOffset?btn('هذا الأسبوع','weekToday'):'')+btn('التالي','week',1)+'</div><div class="actions">'+(staff()?btn(allGroups?'الصف الحالي فقط':'جميع الصفوف','toggle'):'')+(can('slot')?primary('＋ موعد للصف الحالي','slot'):'')+'</div></div>'
 const range='<p class="weekRange" aria-live="polite">'+label(days[0])+(days[0].slice(0,4)!==days[6].slice(0,4)?' '+days[0].slice(0,4):'')+' إلى '+label(days[6])+' '+days[6].slice(0,4)+' · بتوقيت القاهرة</p>'
 return card(staff()&&allGroups?'جدول المعلم لكل الصفوف':'جدول '+grades[g],controls+range+'<div class="week">'+calendarDays+'</div>')+card('المواعيد المسجلة',slots.length?list(slots,x=>row(slotText(x),tag(x.when.slice(0,10)))):'<p class="muted">لا توجد مواعيد مسجلة حتى الآن.</p>')
}
function moveDialog(id,date){
 const x=db.slots.find(s=>s.id===id)
 if(!x||x.readOnly||!can('slot'))return
 const when=date?date+x.when.slice(10):x.when
 modal('نقل الحصة','<form id="moveTime"><strong>'+esc(x.title)+'</strong><p>الموعد الحالي <bdi>'+esc(x.when.replace('T',' '))+'</bdi></p><label>الموعد الجديد بتوقيت القاهرة<input type="datetime-local" name="when" required value="'+esc(when)+'"></label><p>التغيير لهذه الحصة فقط، بنفس المدة والمشاركين.</p>'+submit('تأكيد النقل')+'</form>')
 $('#moveTime').onsubmit=async ev=>{
  ev.preventDefault();ev.stopPropagation()
  const form=ev.currentTarget,when=form.elements.when.value
  if(!form.reportValidity()||form.inert)return
  form.inert=true
  try{
   await update({op:'moveSlot',slot:x.id,g:x.g,previous:x.when,when})
   weekOffset=Math.floor((Date.parse(when.slice(0,10))-weekStart(0))/604800000)
   render();notify('تم نقل الحصة')
  }catch(e){error(e)}finally{form.inert=false}
 }
}
function bindCalendar(){
 const grid=app.querySelector('.week')
 if(!grid)return
 let source
 function clear(){grid.querySelectorAll('.landing').forEach(el=>el.classList.remove('landing'))}
 grid.ondragstart=e=>{
  source=e.target.closest('[data-drag-slot]')?.dataset.dragSlot
  if(source){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','حصة')}
 }
 grid.ondragover=e=>{
  const target=e.target.closest('[data-drop-day]')
  if(!source||!target)return
  e.preventDefault();clear();target.classList.add('landing')
 }
 grid.ondrop=e=>{
  const date=e.target.closest('[data-drop-day]')?.dataset.dropDay
  if(source&&date){e.preventDefault();moveDialog(source,date)}
  clear();source=null
 }
 grid.ondragend=()=>{clear();source=null}
}
function newSlot(){modal('موعد · '+grades[g],'<form id="slot"><label>اسم الحصة أو المراجعة<input name="title" required></label><label>لمن؟<select name="target"><option value="">الصف بالكامل</option>'+pupils().map(s=>'<option value="'+s.id+'">'+esc(s.name)+'</option>').join('')+'</select></label><label>الموعد بتوقيت القاهرة<input type="datetime-local" required name="when"></label><label>المدة بالدقائق<input type="number" value="60" min="5" max="360" name="duration" required></label><label>عدد الأسابيع شامل أول حصة<input type="number" name="repeat" min="1" max="40" value="1" required></label><label>المكان أو طريقة الحضور<input name="place"></label>'+submit('حفظ الموعد')+'</form>')}
function levelBoxes(limit,selected){
 return '<div class="levelBoxes">'+limit.map(i=>'<label><input type="checkbox" name="levels" value="'+i+'" '+(selected.includes(i)?'checked':'')+'>'+grades[i]+'</label>').join('')+'</div>'
}
function teacherList(){
 return card('فريق التدريس',primary('＋ إضافة معلم','instructor')+(!demo?primary('المركز المالي','finance')+btn('حسابات المعلمين الشهرية','schoolPayroll'):'')+'<p>لكل معلم حساب ومادة وصفوف محددة. لكل صف قائمة طلاب وحضور وشهرية مشتركة بين المواد. تظل الدروس والامتحانات والواجبات خاصة بكل معلم.</p>'+list(db.teachers,x=>row('<b>'+esc(x.name)+'</b> · '+esc(x.subject)+'<br><small>'+esc(x.username)+' · '+x.levels.length+' صفوف</small>',tag(x.active?'نشط':'غير نشط')+btn('إدارة المعلم','instructor',x.id))))
}
function teacherForm(id){
 const x=db.teachers.find(t=>t.id===id)
 modal(x?'إدارة المعلم':'معلم جديد','<form id="instructor"><input type="hidden" name="member" value="'+id+'"><label>اسم المعلم<input name="name" required maxlength="70" value="'+esc(x?.name)+'" '+(id==='F'?'readonly':'')+'></label><label>اسم الدخول<input name="username" minlength="3" maxlength="48" required value="'+esc(id==='F'?'Fathalla Omar':x?.username)+'" '+(x?'readonly':'')+'></label><label>المادة<input name="subject" required maxlength="60" value="'+esc(x?.subject)+'"></label><h3>الصفوف المسندة</h3>'+levelBoxes(grades.map((_,i)=>i),x?.levels||[])+'<h3>صلاحيات إضافية</h3><label><input type="checkbox" name="listed" '+((x?.listed??(id==='F'))?'checked':'')+'>عرض اسم المعلم ومادته وصفوفه للزوار وفتح الحجز</label><label><input type="checkbox" name="billing" '+(x?.billing?'checked':'')+'>الشهرية وتسجيل المدفوعات للصفوف المحددة</label><label><input type="checkbox" name="accounts" '+(x?.accounts?'checked':'')+'>إدارة حسابات الطلاب وكلمات مرورهم في الصفوف المحددة</label><small>كل معلم يقدر ينشئ طلابًا في صفوفه. إدارة الحسابات تتيح أيضًا تعديلها والوصول لكلمات المرور.</small>'+actions(x?.active)+'</form>')
}
function customField(studentPassword=false){
 return db.isAdmin||studentPassword&&db.faculty?'<label>كلمة مرور من اختيارك (اختياري)<input type="password" name="custom" autocomplete="new-password" minlength="12" maxlength="128" placeholder="اتركها فارغة للتوليد العشوائي"></label><small>١٢ حرفًا على الأقل. عند إصدار كلمة مرور، تُولّد تلقائيًا إذا تركت الحقل فارغًا.</small>':''
}
function actions(active){
 if(!active)return customField()+'<button class="primary" value="rotate">تفعيل الحساب وإصدار كلمة المرور</button>'
 return '<div class="actions"><button class="primary" value="save">حفظ التعديلات</button><button value="disable">إيقاف الحساب</button></div><small>حفظ التعديلات يُبقي كلمة المرور الحالية كما هي.</small><details class="passwordChange"><summary>تغيير كلمة المرور فقط عند الحاجة</summary>'+customField()+'<button value="rotate">إعادة تعيين كلمة المرور</button></details>'
}
function ownerSelect(){
 return '<label>المدرس والمادة<select name="owner" required>'+db.teachers.filter(t=>t.active&&t.levels.includes(g)).map(t=>'<option value="'+t.id+'">'+esc(t.name)+' · '+esc(t.subject)+'</option>').join('')+'</select></label>'
}
function contextPicker(){
 if(!db.assistant||!db.contexts?.length)return ''
 return '<div class="card"><label>تعمل الآن مع<select id="activeTeacher">'+db.contexts.map(t=>'<option value="'+t.id+'" '+(db.context===t.id?'selected':'')+'>'+esc(t.name)+' · '+esc(t.subject)+'</option>').join('')+'</select></label><small>لكل معلم صفوف ومهام مستقلة.</small></div>'
}
function assistantSettings(){
 return card('فريق المساعدين',primary('＋ إضافة مساعد','member')+'<p>يمكن ربط الحساب نفسه بعدة معلمين. حدّد لكل معلم الصفوف وأقصى المهام التي يمكنه تكليف المساعد بها.</p>'+list(db.members,m=>row('<b>'+esc(m.username)+'</b><br>'+m.links.map(x=>{let t=db.teachers.find(y=>y.id===x.lead);return '<small>'+esc(t?.name)+' · '+esc(t?.subject)+' · '+x.levels.length+' صفوف نشطة</small>'}).join('<br>'),tag(m.disabled?'موقوف':'نشط')+btn('إدارة الحساب','member',m.id))))
}
function rights(keys,selected,name){
 return keys.map(k=>'<label><input type="checkbox" name="'+name+'" value="'+k+'" '+(selected.includes(k)?'checked':'')+'>'+permissions[k]+'</label>').join('')
}
function memberForm(id){
 const m=db.members.find(x=>x.id===id)
 const fields=db.teachers.filter(t=>t.active||m?.links.some(x=>x.lead===t.id)).map(t=>{
 const link=m?.links.find(x=>x.lead===t.id)
 return '<fieldset class="teacherLink" data-id="'+t.id+'"><legend><label><input type="checkbox" name="connect" '+(link?'checked':'')+'>'+esc(t.name)+' · '+esc(t.subject)+'</label></legend><div class="linkBody"><b>الصفوف المتاحة</b>'+levelBoxes(t.levels,link?.limit||[])+'<b>المهام المسموحة</b>'+rights(Object.keys(permissions),link?.cap||[],'cap')+(link?'<label class="line"><input type="checkbox" name="resetLink">تفعيل كل الاختيارات الآن بدل توزيع المعلم الحالي</label>':'')+'</div></fieldset>'
 }).join('')
 modal(m?'إدارة '+m.username:'حساب مساعد جديد','<form id="assistant"><input name="member" type="hidden" value="'+id+'"><label>اسم المستخدم<input required minlength="3" maxlength="48" name="username" autocomplete="off" value="'+esc(m?.username)+'" '+(m?'readonly':'')+'></label><p>اختر معلمًا أو أكثر. عند أول ربط يبدأ المساعد بالاختيارات المحددة، ويستطيع المعلم تقليلها أو إيقاف التكليف. إلغاء علامة المعلم يفصل المساعد عنه فقط.</p>'+fields+actions(m&&!m.disabled)+'</form>')
}
function assignList(){
 return card('مساعدو مادتي','<p>كل تغيير يخص مادتك فقط. يستطيع الأدمن ربط مساعد آخر بك أو تعديل حدود التكليف.</p>'+list(db.delegated,x=>row('<b>'+esc(x.name)+'</b><br>'+tag(x.levels.length?'نشط':'متوقف لديك')+'<br><small>'+x.levels.map(i=>grades[i]).join(' · ')+'</small><br><small>'+x.permissions.map(k=>permissions[k]).join(' · ')+'</small>',btn('إدارة التكليف','assign',x.id)+(x.levels.length?btn('إيقاف عندي','suspend',x.id):''))))
}
function assignmentForm(id){
 const x=db.delegated.find(a=>a.id===id)
 modal('توزيع المهام · '+x.name,'<form id="assign"><input type="hidden" name="member" value="'+id+'"><h3>الصفوف النشطة</h3>'+levelBoxes(x.limit,x.levels)+'<h3>المهام النشطة</h3>'+rights(x.cap,x.permissions,'permissions')+'<small>إلغاء كل الصفوف يوقف وصول المساعد إلى مادتك. تظل مهامه مع باقي المعلمين كما هي.</small><br>'+submit('حفظ التكليف')+'</form>')
}
function study(){
 const p=staff()?null:pupils()[0],tasks=db.tasks.filter(scoped),pending=tasks.filter(x=>!p?.submissions?.[x.id]).sort((a,b)=>a.deadline-b.deadline)
 const done=exams().filter(e=>p?.work[e.id]?.end&&!p.work[e.id].pending)
 let report=p?card('تقدمي',row('الواجبات المسلّمة',tag((tasks.length-pending.length)+' / '+tasks.length))+row('متوسط الامتحانات المصححة',tag(done.length?Math.round(done.reduce((sum,e)=>sum+p.work[e.id].score/e.q.length,0)*100/done.length)+'٪':'لا نتائج بعد'))+list(done.filter(e=>p.work[e.id].score<e.q.length),e=>row('راجع · '+esc(e.title),tag(status(e,p))))):''
 return report+card(p?'واجبات لم أسلّمها':'واجبات الصف',list(pending,t=>row(esc(t.title),tag((t.deadline<Date.now()?'انتهى · ':'')+date(t.deadline)))))+card('الامتحانات المفتوحة',list(exams().filter(e=>!e.closed&&!p?.work[e.id]?.end),e=>row(esc(e.title),tag(e.minutes+' دقيقة'))))+card('أهم نقاط الدروس والمراجعات','<p class="muted">مقتطفات من شرح المعلم المكتوب، لا تشمل محتوى الملفات المرفقة.</p>'+list(lessons(),l=>{const lines=[...new Set(l.text.split(/[.؟!،؛\\n]+/).map(x=>x.trim()).filter(Boolean))];const preview=lines.slice(0,3).map(x=>'<li>'+esc(x.slice(0,220))+(x.length>220?'…':'')+'</li>').join('');return '<section class="line"><h3>'+esc(l.title)+'</h3><ul>'+preview+'</ul>'+(l.pdf?btn('تحميل PDF','pdf',l.id):'')+'</section>'}))+btn('طباعة الملخص','print')
}
function reviewControls(model){
 const explanation=model.active?'تخصيص محلي من نتائجك المتكررة. اجتاز النموذج مقارنة زمنية على '+model.heldOut+' نتائج. يؤثر في ترتيب الوقت فقط.':
  model.count<24?'الخطة الأساسية · '+model.count+' من ٢٤ نتيجة متكررة مطلوبة لبدء تقييم التخصيص.':'الخطة الأساسية · لم يثبت تحسن التخصيص بعد.'

 return '<details class="dayHub reviewBudget"><summary>مراجعة اليوم · وزّع وقتك</summary><label>عندك كام دقيقة؟<select id="studyMinutes">'+[5,10,15,20,30,45,60].map(n=>'<option '+(n===20?'selected':'')+'>'+n+'</option>').join('')+'</select></label><p class="muted">'+explanation+'</p><section aria-live="polite" id="reviewList"></section><small>اقتراح من آخر نتيجة معلنة وتأخر المراجعة. جرّب تسترجع الفكرة أولًا ثم راجع الشرح. الحد لكل درس ٢٠ دقيقة.</small></details>'
}
function renderBudget(choices,budget){
 const plan=allocateReview(choices,budget)
 const used=plan.reduce((sum,x)=>sum+x.minutes,0)
 const duration=n=>n+(n<=10?' دقائق':' دقيقة')
 const line=x=>row('<b>'+esc(x.lesson.title)+' · '+duration(x.minutes)+'</b><br><small>آخر نتيجة '+Math.round(x.ratio*100)+'٪ · '+(x.late?'متأخر '+x.late+' يوم':'مستحق اليوم')+'</small>',btn('راجع الدرس','extract',esc(x.lesson.id)))
 $('#reviewList').innerHTML='<p>'+duration(used)+' للمراجعة'+(used<budget?' · متبقي '+duration(budget-used)+' للراحة أو التدريب':'')+'</p>'+list(plan,line)
}
function upcoming(slots){
 const now=day()+'T'+new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit'}).format(new Date())
 return slots.reduce((first,x)=>x.when>=now&&(!first||x.when<first.when)?x:first,null)
}
function dailyHub(plan){
 const messages=db.inbox?.filter(x=>x.unread).length||0
 const next=upcoming(db.slots.filter(scoped))
 const link=(i,title,note)=>visible(i)?'<button type="button" data-op="nav" data-id="'+i+'"><b>'+esc(title)+'</b><small>'+esc(note)+'</small></button>':''
 const staffMode=staff()
 const person=pupils()[0]
 const tasks=db.tasks.filter(scoped)
 const due=staffMode?[]:tasks.filter(x=>!person?.submissions?.[x.id]&&x.deadline>Date.now()).sort((a,b)=>a.deadline-b.deadline)
 const pending=staffMode&&can('grade')?exams().filter(e=>!e.hideMarks).reduce((sum,e)=>sum+rosterFor(e).filter(s=>s.work?.[e.id]?.pending).length,0):0
 const work=staffMode&&can('grade')?tasks.reduce((sum,t)=>sum+rosterFor(t).filter(s=>{const a=s.submissions?.[t.id];return a&&a.score===undefined}).length,0):0
 const started=staffMode?[]:exams().filter(e=>!e.closed&&person?.work?.[e.id]&&!person.work[e.id].end)
 let items=''
 if(staffMode){
  if(db.isAdmin)items+=link(22,'طلبات الانضمام','متابعة الحجوزات')
  if(can('grade'))items+=link(3,'تصحيح الامتحانات',pending+' إجابات معلّقة')+link(12,'تسليمات الواجبات',work+' بانتظار التقييم')
  if(can('roll'))items+=link(2,'حضور اليوم',pupils().filter(s=>!s.days?.[dayKey(day())]).length+' دون تسجيل')
  if(!demo)items+=btn('مهام الفريق والموافقات','desk')
 }else{
  if(started.length)items+=link(3,'امتحانات بدأت حلّها',started.length+' · راجع وقت التسليم')
  items+=link(12,'واجبات مطلوبة · '+due.length,due.length?due[0].title+' · '+date(due[0].deadline):'لا توجد واجبات مفتوحة دون تسليم')
  if(canStudy()&&plan.length)items+=btn('<b>راجع الآن</b><small>'+esc(plan[0].lesson.title)+'</small>','extract',esc(plan[0].lesson.id))
  else if(visible(4))items+=link(4,'مكتبة الدروس','اختر درسًا للمذاكرة')
  if(canStudy())items+=btn('اسأل المدرّس الذكي','arabicTalk')
 }
 if(next)items+=link(8,'الحصة القادمة',next.title+' · '+next.when.replace('T',' '))
 if(!demo)items+=btn('<b>التنبيهات</b><small>'+messages+' غير مقروءة</small>','inbox')
 return '<section class="dayHub"><h2>'+(db.isAdmin?'متابعة الإدارة':db.assistant?'مهام المساعد':staffMode?'متابعة التدريس':'مركز المذاكرة')+'</h2><div>'+items+'</div></section>'
}
function familySummary(c){
 const due=c.tasks.filter(x=>!x.submitted&&x.deadline>Date.now()).length
 const tests=c.openExams.filter(e=>e.status!=='مغلق').length
 const next=upcoming(c.slots)
 return '<section class="dayHub"><h2>متابعة '+esc(c.name)+'</h2><div><div>واجبات مطلوبة <b>'+due+'</b></div><div>امتحانات مفتوحة <b>'+tests+'</b></div><div>الحصة القادمة <b>'+(next?esc(next.when.replace('T',' ')):'لا يوجد موعد')+'</b></div></div></section>'
}
function collectionChart(people,sums){
 const net=sums.paid+sums.left
 const ratio=net>0?Math.round(100*sums.paid/net):0
 const detail=(title,key,color)=>{
  const amount=sums[key],rows=people.map(s=>[s.name,balance(s)[key]]).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])
  return '<details class="bar-'+color+'"><summary>'+title+' · '+money(amount)+'<progress aria-label="'+title+'" value="'+amount+'" max="'+Math.max(1,net+sums.cut)+'"></progress></summary>'+list(rows,([name,v])=>row(esc(name),money(v)))+'</details>'
 }
 return '<section class="collectionChart"><h3>'+(net>0?'نسبة التحصيل بعد الخصم · '+ratio+'٪':'لا توجد مستحقات صافية')+'</h3><small>اختر بندًا لعرض الطلاب حسب المبلغ. الأشرطة من إجمالي المستحقات قبل الخصم.</small>'+detail('المحصّل','paid','paid')+detail('المتبقي','left','left')+detail('الخصم','cut','cut')+'</section>'
}
function studentHome(p){
 let results=exams().filter(e=>p.work[e.id]?.end)
 let slots=db.slots.filter(s=>s.when.slice(0,10)>=day()).sort((a,b)=>a.when.localeCompare(b.when))
 return '<div class="hero vista">'+river+'<div><p>ملفي الدراسي</p><h1>'+esc(p.name)+'</h1><p>'+grades[g]+' · منصة بيان</p>'+btn('جدولي','nav',8)+btn('ملخص المذاكرة','summary')+'</div></div><div class="cols"><div>'+card('درجاتي وتعليقات المعلم',examList(results))+card('امتحانات متاحة',examList(exams().filter(e=>!e.closed&&!p.work[e.id]?.end)))+'</div><div>'+card('المواعيد القادمة',list(slots.slice(0,4),s=>row(slotText(s),tag(s.when.slice(0,10)))))+card('محتوى صفي',btn('الدروس','nav',4)+btn('المراجعات','nav',7))+'</div></div>'
}
function library(reviewMode){
 const rows=lessons().filter(l=>!!l.review===reviewMode)
 const more=(label,items)=>items?'<details class="lessonMore"><summary>'+label+'</summary><div class="actions">'+items+'</div></details>':''
 const tools=(can('lesson')?primary(reviewMode?'＋ نشر مراجعة':'＋ نشر درس','lesson'):'')+
  (canStudy()?btn('محادثة عربية','arabicTalk'):'')+more('أدوات المذاكرة',btn('ملخص المذاكرة','summary')+
  (can('lesson')?btn('استوديو نُطق','voiceDesk'):'')+(canStudy()?btn('اختبار الصوت والجهاز','voiceCheck'):''))
 const controls=rows.length?'<div class="findLessons"><input id="findLesson" type="search" maxlength="100" placeholder="ابحث بالعنوان أو كلمة من الشرح" aria-label="بحث في الدروس"><select id="lessonType" aria-label="نوع المحتوى"><option value="all">كل المحتوى</option><option value="pdf">ملف PDF</option><option value="audio">صوت</option><option value="exam">امتحان مرتبط</option><option value="text">شرح مكتوب</option><option value="external">رابط خارجي</option></select><select id="lessonOrder" aria-label="ترتيب الدروس"><option value="recent">الأحدث أولًا</option><option value="old">الأقدم أولًا</option><option value="title">حسب العنوان</option></select></div><div class="shelfLine"><span id="lessonCount" role="status"></span><button type="button" id="lessonCompact" aria-pressed="false">عرض مختصر</button><button type="button" id="lessonReset">مسح الفلاتر</button></div>':''
 const entries=rows.map(l=>{
  const linked=exams().filter(e=>e.lesson===l.id||e.coverage?.includes(l.id))
  const kinds=[l.pdf&&'pdf',l.audio&&'audio',linked.length&&'exam',l.url&&'external',l.text&&'text'].filter(Boolean).join(' ')
  const text=l.text||''
  const paper=text.length>215?'<details class="lessonFull"><summary>اقرأ الشرح كاملًا</summary><p class="paper">'+esc(text)+'</p></details>':text?'<p class="paper">'+esc(text)+'</p>':''
  const actions=shareButton('lesson',l)+(canStudy()?btn('ملخص الدرس','extract',l.id):'')+(!staff()&&canStudy()&&/[ء-غف-ي]/u.test(l.text)?btn('تدريب القراءة','practice',l.id):'')+(l.audio?primary('استمع للدرس','listen',l.id):'')+(!l.pdf&&l.text&&canStudy()?btn('المعلّم الصوتي','tutor',l.id):'')+(l.pdf?primary('تنزيل PDF','pdf',l.id)+(canStudy()?btn(can('grade')?'توليد امتحان من PDF':'المعلّم الصوتي وبطاقات المراجعة','tutor',l.id):''):'')+(l.url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(l.url)+'">المادة الخارجية</a>':'')+(can('grade')?more('إعداد امتحان',btn('＋ امتحان مرتبط','exam',l.id)+(l.pdf?btn('اقتراح أسئلة من PDF','pdfQuestions',l.id):'')):'')
  const minutes=text.trim()?Math.ceil(text.trim().split(/\s+/).length/160):0
  const badges=[minutes&&'قراءة ≈ '+minutes+' د',l.pdf&&'PDF',l.audio&&'صوت',linked.length&&'امتحان',l.url&&'رابط'].filter(Boolean).map(x=>'<span>'+x+'</span>').join('')
  return '<article class="card lessonItem" tabindex="-1" data-lesson="'+esc(l.id)+'" data-time="'+(Number(l.at)||0)+'" data-formats="'+kinds+'"><small>'+esc(l.subject||'اللغة العربية')+' · '+date(l.at)+'</small><h2>'+esc(l.groupTitle?l.groupTitle+' · '+l.title:l.title)+'</h2><div class="lessonTags">'+badges+'<button type="button" class="peekLesson" aria-expanded="false">فتح الدرس</button></div><div class="lessonBody">'+paper+'<div class="actions">'+actions+'</div>'+(linked.length?examList(linked):'')+'</div></article>'
 }).join('')
 return '<section class="lessonShelf"><div class="actions">'+tools+'</div>'+controls+entries+'<p id="lessonEmpty" role="status" '+(rows.length?'hidden':'')+'>'+(rows.length?'لا توجد نتيجة مطابقة. جرّب كلمة أخرى أو اختر كل المحتوى.':reviewMode?'لم تُنشر مراجعات هنا بعد.':'لم تُنشر دروس هنا بعد.')+'</p></section>'
}
function bindShelf(){
 const shelf=$('.lessonShelf'),order=$('#lessonOrder'),compact=$('#lessonCompact')
 const cards=Array.from(shelf.querySelectorAll('.lessonItem'))
 function sort(){
  const byTitle=new Intl.Collator('ar',{numeric:true})
  cards.sort((a,b)=>order.value==='title'?byTitle.compare(a.querySelector('h2').textContent,b.querySelector('h2').textContent):
    (a.dataset.time-b.dataset.time)*(order.value==='recent'?-1:1))
  for(const card of cards)shelf.insertBefore(card,$('#lessonEmpty'))
  filterLessons()
 }
 order.onchange=sort
 $('#lessonReset').onclick=()=>{
  $('#findLesson').value='';$('#lessonType').value='all';order.value='recent';sort();$('#findLesson').focus()
 }
 compact.onclick=()=>{
  const on=shelf.classList.toggle('compactShelf')
  compact.setAttribute('aria-pressed',String(on))
  compact.textContent=on?'عرض كامل':'عرض مختصر'
 }
 for(const card of cards){
  const peek=card.querySelector('.peekLesson')
  peek.onclick=()=>{
   const open=card.classList.toggle('peekOpen')
   peek.setAttribute('aria-expanded',String(open));peek.textContent=open?'طي الدرس':'فتح الدرس'
  }
 }
 sort()
}
function filterLessons(){
 const simplify=s=>s.toLowerCase().replace(/[ً-ْٰـ]/gu,'').replace(/[إأآ]/gu,'ا')
 const words=simplify($('#findLesson').value.trim()).split(/\s+/)
 const kind=$('#lessonType').value
 let count=0
 for(const el of document.querySelectorAll('.lessonItem')){
  const text=simplify(el.querySelector('small').textContent+' '+el.querySelector('h2').textContent+' '+(el.querySelector('.paper')?.textContent||''))
  el.hidden=!(kind==='all'||el.dataset.formats.split(' ').includes(kind))||!words.every(w=>text.includes(w))
  if(!el.hidden)count++
 }
 $('#lessonCount').textContent=count+' من '+document.querySelectorAll('.lessonItem').length
 $('#lessonEmpty').hidden=count>0
}
function overview(){
 let dueMonth=day().slice(0,7)
 let totals=db.students.reduce((r,s)=>{r.paid+=s.fees?.[dueMonth]||0;r.fee+=(s.fees?.['due:'+dueMonth]??s.fee??0)-(s.fees?.['discount:'+dueMonth]||0);r.here+=Number(s.days[day()]==='حاضر');r.pending+=Object.values(s.work).filter(x=>x.pending).length;return r},{paid:0,fee:0,here:0,pending:0})
 let summary=card('نظرة عامة · '+dueMonth,row('إجمالي الطلاب',tag(db.students.length)) +row('حضور اليوم',tag(totals.here))+(can('grade')?row('إجابات تنتظر التصحيح',tag(totals.pending)):'')+(can('pay')?row('المحصّل العام دون المجموعات',tag(totals.paid+' ج.م'))+row('المتبقي هذا الشهر',tag((totals.fee-totals.paid)+' ج.م')):''))
 return summary+['المرحلة الابتدائية','المرحلة الإعدادية','المرحلة الثانوية'].map((title,j)=>!db.levels.some(i=>(i<6?0:i<9?1:2)===j)?'':card(title,'<div class="years">'+grades.map((label,i)=>{if(!db.levels.includes(i)||(i<6?0:i<9?1:2)!==j)return ''
 let students=db.students.filter(s=>s.g===i)
 return '<div class="year"><h3>'+label+'</h3>'+students.length+' / 50 طالبًا<br>الحضور اليوم · '+students.filter(s=>s.days[day()]==='حاضر').length+'<br>'+db.lessons.filter(l=>l.g===i).length+' درس ومراجعة<br>'+btn('فتح الصف','group',i)+'</div>'}).join('')+'</div>')).join('')
}

function settings(){return card('بيانات حسابي',row('اسم الدخول',db.isAdmin?esc(db.admin):'Fathalla Omar')+'<p>تغيير كلمة المرور ينهي جلسات الحساب في هذه النسخة فقط. تعديل الملفات على الجهاز لا يغيّر كلمة المرور هنا.</p><form id="password"><label>كلمة المرور الحالية<input type="password" name="old" required autocomplete="current-password"></label><label>كلمة مرور جديدة · ١٢ حرفًا فأكثر<input type="password" name="password" required minlength="12" maxlength="128" autocomplete="new-password"></label>'+submit('تغيير كلمة المرور وإنهاء الجلسات')+'</form>')}
function taskList(){
 return (staff()?card('واجبات '+grades[g],primary('＋ واجب جديد','task')):'')+list(db.tasks.filter(scoped),x=>{
 let sub=pupils()[0]?.submissions?.[x.id]
 return card(esc(x.groupTitle?x.groupTitle+' · '+x.title:x.title),shareButton('task',x)+tag(x.subject||'اللغة العربية')+' <small>آخر موعد · '+date(x.deadline)+'</small><p class="paper">'+esc(x.text)+'</p>'+(x.audio?btn('استمع للواجب','listenTask',x.id):'')+(x.pdf?btn('تنزيل الواجب','paper',x.id):'')+(staff()?btn('متابعة التسليم والتصحيح','papers',x.id):sub?tag(sub.score===undefined?'تم التسليم':sub.score+' / 100')+btn('ملفي','paper',x.id+':'+pupils()[0].id)+'<p>'+esc(sub.comment)+'</p>':Date.now()<x.deadline?primary('رفع الحل','upload',x.id):tag('انتهى الموعد')))
 })
}
function papers(id){
 modal('متابعة الواجب',list(rosterFor(db.tasks.find(x=>x.id===id)),p=>{let sub=p.submissions?.[id];return row(esc(p.name),sub?btn('تنزيل الحل','paper',id+':'+p.id)+'<form class="markTask"><input name="id" type="hidden" value="'+p.id+'"><input name="task" type="hidden" value="'+id+'"><label>الدرجة من ١٠٠<input type="number" name="score" required min="0" max="100" value="'+esc(sub.score)+'"></label><textarea name="comment" required placeholder="تعليق الطالب">'+esc(sub.comment)+'</textarea>'+submit('إرسال التقييم')+'</form>':tag('لم يسلّم'))}))
}

let draftTimeout,saving=Promise.resolve(),live=null,draftVersion=0
function queueSave(){
 const form=$('#solve')
 if(!form||form.querySelector('fieldset')?.disabled)return
 const version=++draftVersion
 const local=form.cache.stage(answersOf(form,test(exam).q))
 $('#saveState').textContent=local?'مسودة في هذا التبويب · في انتظار تأكيد الخادم':'لا تغلق الصفحة · التخزين المحلي غير متاح'
 clearTimeout(draftTimeout)
 draftTimeout=setTimeout(()=>persistDraft(version),350)
}
window.addEventListener('online',()=>{if($('#solve'))queueSave()})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&$('#solve')){clearTimeout(draftTimeout);persistDraft()}
})
async function playLive(stream){
 const video=$('video')
 if(!video||!stream)return
 video.hidden=false
 video.muted=true
 video.playsInline=true
 if(video.srcObject!==stream)video.srcObject=stream
 try{await video.play();if(video.isConnected)video.controls=false}
 catch{if(video.isConnected&&video.srcObject===stream){video.controls=true;$('#liveState').textContent='اضغط تشغيل على الفيديو لبدء العرض'}}
}
function cameraPanel(sharing){
 if(demo)return '<p>الكاميرا متاحة في النسخة المتصلة فقط</p>'
 return '<div class="video"><p id="liveState" role="status"></p><video autoplay muted playsinline hidden></video><canvas hidden width="384" height="256"></canvas>'+btn('إيقاف البث','stopVideo')+(sharing?btn('طلب إذن للإكمال دون كاميرا','ask')+btn('تحقق من الإذن','check')+'<p id="notice"></p>':'')+'</div>'
}
function gate(paused=false){
 const work=pupils()[0]?.work[exam]
 const resume=work&&!work.end
 const note=paused&&resume?'<div class="resumeNotice" role="alert"><strong>توقّف الحل مؤقتًا، والوقت مستمر.</strong><p>ارجع من نفس التبويب بعد عودة الاتصال، وافتح الكاميرا لاستعادة إجاباتك. انتظر تأكيد الحفظ قبل التسليم.</p></div>':''
 modal(test(exam).title,note+'<p>للبدء شارك الفيديو مع المعلم والأدمن'+(db.hasMonitor?' والمساعد المفوّض':'')+'. لا صوت ولا تسجيل داخل المنصة. لا تبدأ قبل موافقة ولي الأمر.</p><p>إيقاف الكاميرا يوقف الحل دون إيقاف المؤقت حتى العودة أو الموافقة على الإعفاء. اطلب الإعفاء قبل البدء إذا لم ترغب بالمشاركة.</p><div class="actions">'+primary(resume?'إعادة تشغيل الكاميرا ومتابعة الحل':'فتح الكاميرا وبدء الامتحان','share')+btn('طلب إعفاء','ask')+btn('تحقق من الإذن','check')+'</div><p id="notice"></p>')
}
async function checkPermit(){
 let r=await call({op:'pulse',exam})
 if(r.permission==='yes'){if($('#solve')){clearTimeout(draftTimeout);await persistDraft()}stopVideo();await launchExam()}
 else $('#notice').textContent=r.permission==='no'?'رُفض الطلب':r.permission==='waiting'?'الطلب قيد المراجعة':'لم ترسل طلبًا بعد'
}
async function launchExam(){
 let result=await call({op:'start',exam})
 if(result.login){stopVideo();dlg.close();db=result;render();return}
 db=result;if(pupils()[0].work[exam]?.end){stopVideo();render();receipt(exam);return}solve(exam)
 if(live){await playLive(live.stream);$('#liveState').textContent='● مشاركة الكاميرا نشطة'}
}
function persistDraft(version=++draftVersion){
 let f=$('#solve');if(!f)return saving
 let id=exam,answers=answersOf(f,test(id).q)
 saving=saving.then(async()=>{
  if(version!==draftVersion&&f===$('#solve'))return
  const r=await call({op:'draft',exam:id,answers})
  if(!r.saved)throw Error()
  f.cache.confirm(answers)
  if(f===$('#solve')&&version===draftVersion)$('#saveState').textContent='✓ أكّد الخادم الحفظ الساعة '+new Date().toLocaleTimeString('ar-EG')+' · لم تُسلّم بعد'
 }).catch(()=>{
  if(f!==$('#solve')||version!==draftVersion||f.querySelector('fieldset')?.disabled)return
  $('#saveState').textContent='تعذّر الحفظ · اترك الصفحة مفتوحة لإعادة المحاولة'
  draftTimeout=setTimeout(()=>{if(f===$('#solve')&&version===draftVersion)persistDraft(version)},3000)
 })
 return saving
}
function stopVideo(){
 let s=live;live=null
 if(s){clearTimeout(s.timer);s.stream?.getTracks().forEach(t=>t.stop());s.pcs.forEach(pc=>pc.close());call({op:'endVideo',...s.ids}).catch(()=>{})}
 const v=$('video'),c=$('canvas')
 if(v){v.srcObject=null;v.hidden=true}
 if(c){c.width=c.width;c.hidden=true}
 if($('#liveState'))$('#liveState').textContent='الكاميرا متوقفة'
}
function pauseExam(){
 stopVideo()
 if($('#solve')){clearTimeout(draftTimeout);persistDraft();gate(true)}
}
dlg.addEventListener('close',()=>{if(!dlg.open){clearTimeout(draftTimeout);if($('#solve'))persistDraft();stopVideo();dlg.innerHTML=''}})
window.addEventListener('pagehide',()=>{
 if(!db?.login&&pageBinding)rememberRoute({programRoute,liveAccount:!demo&&!db.independent,binding:pageBinding,page,g,batch:batchId,context:db.context,term:manualTerm,child:chosenChild,month,week:weekOffset})
 else forgetRoute()
 leaving=true
 const form=$('#solve')
 clearTimeout(draftTimeout)
 if(form&&db&&!demo&&!db.login&&pageBinding&&!form.querySelector('fieldset')?.disabled){
  const answers=answersOf(form,test(exam).q)
  call({op:'draft',exam,answers}).catch(()=>{})
 }
 stopVideo()
 pageBinding='';db={login:true};chosenChild='';batchId='';profile=null;exam=null;user=null
 dlg.close();dlg.replaceChildren();app.replaceChildren()
})
window.addEventListener('pageshow',ev=>{
 if(ev.persisted){location.reload();return}
 if(db?.login&&$('#login')&&!$('#credentials input'))$('#login').reset()
})
function session(id){
 stopVideo()
 return live={ids:{exam,id},pcs:new Map(),seq:0}
}
async function describe(pc,desc){
 await pc.setLocalDescription(desc)
 if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')resolve()};setTimeout(resolve,4000)})
 return pc.localDescription.sdp
}
async function offer(s,viewer){
 const pc=new RTCPeerConnection()
 s.pcs.set(viewer,pc)
 pc.addTrack(s.stream.getVideoTracks()[0],s.stream)
 const sdp=await describe(pc,await pc.createOffer())
 if(live!==s)return
 pc.ticket=(await call({op:'offer',...s.ids,sdp,viewer})).nonce
}
async function frame(s){
 let c=s.canvas
 c.getContext('2d').drawImage(s.input,0,0,c.width,c.height)
 return call({op:'frame',...s.ids,frame:c.toDataURL('image/jpeg',.52)})
}
async function beginCamera(){
 const s=session()
 try{
 let stream=await navigator.mediaDevices.getUserMedia({video:{width:384,height:256},audio:false})
 if(live!==s||!dlg.open){stream.getTracks().forEach(t=>t.stop());return}
 s.stream=stream
 stream.getVideoTracks()[0].onended=()=>{if(live===s)pauseExam()}
 $('#notice').textContent='● الكاميرا تعمل · جارٍ بدء الامتحان'
 if(db.localVideo){
 s.input=document.createElement('video');s.input.muted=true;s.input.srcObject=stream;await s.input.play()
 s.canvas=document.createElement('canvas');s.canvas.width=384;s.canvas.height=256
 await frame(s)
 }else for(let role of db.hasMonitor?['F','T','A']:['F','T'])await offer(s,role)
 if(live!==s)return
 await saving;await launchExam()
 if(live===s)poll(s)
 }catch(e){
  if(live!==s)return
  stopVideo()
  if($('#notice'))$('#notice').textContent=''
  if(!s.stream)throw Error('تعذّر فتح الكاميرا. تحقق من الإذن أو اطلب إعفاءً.')
  if(!navigator.onLine)throw Error('انقطع الإنترنت. أعد تشغيل الكاميرا عند عودة الاتصال.')
  if(/^[ء-ي]/.test(e.message))throw e
  throw Error('تعذّر الاتصال بعد تشغيل الكاميرا. أعد المحاولة من نفس التبويب.')
 }
}
async function watch(id){
 if(demo)return
 const s=session(id)
 $('#liveState').textContent='جارٍ الاتصال…'
 if(!db.localVideo){
 try{
 let r=await call({op:'signal',...s.ids})
 if(!r.offer||live!==s)throw Error()
 const pc=new RTCPeerConnection();s.pcs.set('watch',pc);pc.ticket=r.nonce
 pc.ontrack=ev=>{if(live===s){playLive(ev.streams[0]||new MediaStream([ev.track]))}}
 await pc.setRemoteDescription({type:'offer',sdp:r.offer})
 await call({op:'answer',...s.ids,sdp:await describe(pc,await pc.createAnswer()),nonce:r.nonce})
 }catch{if(live===s)stopVideo();throw Error('لا توجد مشاركة متاحة')}
 }
 poll(s)
}
async function poll(s){
 if(live!==s)return
 const id=s.ids.id
 try{
 let viewers=[]
 if(!id&&(!s.stream.active||s.stream.getVideoTracks()[0].muted))throw Error()
 if(db.localVideo){
 let r=id?await call({op:'watch',...s.ids}):await frame(s)
 if(live!==s)return
 if(id){
 if(!r.frame)throw Error()
 let bitmap=await createImageBitmap(await (await fetchImage(r.frame)).blob())
 if(live!==s){bitmap.close();return}
 let c=$('canvas');c.hidden=false;c.getContext('2d').drawImage(bitmap,0,0);bitmap.close()
 }else{if(!r.viewers)throw Error();viewers=r.viewers}
 }else{
 for(let [role,pc] of s.pcs){
 const r=await call({op:'signal',...s.ids,viewer:role})
 if(live!==s)return
 if(!r.nonce||r.nonce!==pc.ticket){
 if(id)throw Error()
 pc.close();s.pcs.delete(role)
 if(role!=='A')await offer(s,role)
 continue
 }
 if(!id&&r.answer&&!pc.remoteDescription)await pc.setRemoteDescription({type:'answer',sdp:r.answer})
 if(pc.connectionState==='connected')viewers.push(({F:'المعلم',T:'Moustafa Fathalla',A:'المساعد'})[role])
 }
 }
 if(live!==s)return
 $('#liveState').textContent=id?(db.localVideo||$('video').videoWidth&&!$('video').paused?'● مباشر · ':$('video').controls?'اضغط تشغيل · ':'في انتظار الصورة · ')+student(id).name:'● مشاركة الكاميرا نشطة · '+(viewers.join('، ')||'لا مشاهدين حاليًا')
 s.timer=setTimeout(()=>poll(s),db.localVideo?430:2500)
 }catch{if(live===s){pauseExam();if($('#liveState'))$('#liveState').textContent='البث غير متاح'}}
}
function fetchImage(data){return new Response(Uint8Array.from(atob(data.split(',')[1]),x=>x.charCodeAt(0)),{headers:{'Content-Type':'image/jpeg'}})}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('#shown')){dlg.close();dlg.innerHTML=''}})

let soundContext,latestSeq=0,deviceActive=false,ringTimeout
function bell(){
 const n=db.inbox?.filter(x=>x.unread).length||0
 return '<div id="bell" aria-live="polite">'+preferenceBar()+'<a class="helpTool" href="#about" aria-label="المساعدة وحول النظام" title="المساعدة وحول النظام">'+helpIcon+'</a><button type="button" data-op="inbox"  class="bellBtn" aria-label="الإشعارات'+(n?' · '+n+' غير مقروءة':'')+'"><svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17h16c-2-2-2-4-2-7a6 6 0 0 0-12 0c0 3 0 5-2 7M10 20a2.4 2.4 0 0 0 4 0M12 2v2"/></svg>'+(n?'<span class="bellCount">'+(n>=60?'60+':n)+'</span>':'')+'</button></div>'
}
function unlockAudio(){
 if(!window.AudioContext)return
 soundContext??=new AudioContext()
 if(soundContext.state==='suspended')soundContext.resume().catch(()=>{})
}
document.addEventListener('pointerdown',unlockAudio,{once:true})
function activityFeed(events){
 const rows=list(events.slice(0,6),x=>'<div class="feedItem"><span aria-hidden="true">'+
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg></span><div><b>'+
  esc(student(x.s)?.name||x.actor||'المعلم')+'</b> · '+esc(x.label)+'<small>'+date(x.at)+'</small></div></div>')
 return '<details class="card feed"><summary>آخر النشاطات</summary>'+rows+'</details>'
}
function signalNew(){
 const seq=db.inbox?.[0]?.seq||0
 const fresh=seq>latestSeq&&db.inbox?.[0]?.unread
 latestSeq=Math.max(latestSeq,seq)
 if(!fresh||document.hidden||$('#solve')||live)return
 const bell=$('.bellBtn')
 bell?.classList.add('ringing')
 clearTimeout(ringTimeout)
 ringTimeout=setTimeout(()=>bell?.classList.remove('ringing'),1400)
 if(soundContext?.state!=='running'||localStorage.getItem('bayan-muted'))return
 const start=soundContext.currentTime
 {
  const frequency=790,delay=0
  const o=soundContext.createOscillator(),gain=soundContext.createGain()
  o.frequency.value=frequency
  gain.gain.setValueAtTime(.045,start+delay)
  gain.gain.exponentialRampToValueAtTime(.0001,start+delay+.4)
  o.connect(gain);gain.connect(soundContext.destination);o.start(start+delay);o.stop(start+delay+.41)
 }
}
const supportsPush=()=>!demo&&window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window
async function deviceToggle(remove=false,renew=false){
 if(!supportsPush())return
 if(!remove&&!renew&&await Notification.requestPermission()!=='granted')throw Error('اسمح بإشعارات الموقع من إعدادات المتصفح')
 const reg=await navigator.serviceWorker.register('/sw.js')
 await navigator.serviceWorker.ready
 let subscription=await reg.pushManager.getSubscription()
 if(remove){
  if(subscription){
   try{await call({op:'unsubscribe',subscription})}finally{await subscription.unsubscribe()}
  }
  deviceActive=false;return
 }
 if(!subscription&&renew)return
 if(!subscription){
  const {key}=await call({op:'pushKey'})
  if(!key)throw Error('سجّل الدخول مجددًا')
  const bytes=Uint8Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
  subscription=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes})
 }
 const result=await call({op:'subscribe',subscription})
 if(!result.ok)throw Error('لم يكتمل التفعيل')
 deviceActive=true
}
async function refreshInbox(seq,one=false){
 const current=db
 if(!demo){
  const result=await call(seq?{op:one==='remove'?'dismissNotice':one==='unread'?'unreadOne':one?'readOne':'seen',seq:Number(seq)}:{op:'inbox'})
  if(current!==db)return false
  if(result.login){db=result;dlg.close();render();return false}
  db.inbox=result.inbox
 }else if(seq){
  if(one==='remove')dismissNotice(demo,user,Number(seq))
  else markSeen(demo,user,Number(seq),one)
  db.inbox=inbox(demo,user)
 }
 if($('#bell'))$('#bell').outerHTML=bell()
 signalNew()
 return true
}
async function openInbox(seq,one=false){
 if(!await refreshInbox(seq,one))return
 if(supportsPush()){
  const reg=await navigator.serviceWorker.getRegistration()
  deviceActive=!!(await reg?.pushManager.getSubscription())
 }
 const items=db.inbox||[]
 modal('الإشعارات','<div class="noticePanel"><div class="actions">'+(items.some(x=>x.unread)?primary('تحديد الكل كمقروء','seen',items[0].seq):'')+
 (demo?'':btn('واتساب وتيليجرام','channels'))+btn(localStorage.getItem('bayan-muted')?'تشغيل الرنة':'كتم الرنة','mute')+
 (supportsPush()?btn(deviceActive?'إيقاف إشعارات الجهاز':'تفعيل إشعارات الجهاز','device'):'')+'</div><small>'+
 (supportsPush()?'إشعارات الجهاز اختيارية وتعمل خلال صلاحية الجلسة.':'إشعارات الجهاز تحتاج متصفحًا داعمًا. على آيفون أضف المنصة إلى الشاشة الرئيسية وافتحها منها.')+'</small>'+
 (items.length?list(items,x=>row((x.unread?tag('جديد')+' ':'')+esc(x.title)+'<br><small>'+esc([grades[x.g],date(x.at)].filter(Boolean).join(' · '))+'</small>',(x.unread?btn('قراءة','readOne',x.seq):btn('تحديد كغير مقروء','unreadOne',x.seq))+btn('مسح','dismissNotice',x.seq))):'<p>لا توجد إشعارات حاليًا.</p>')+'</div>')
}
navigator.serviceWorker?.addEventListener('message',e=>{
 if(!db||db.login||dlg.open)return
 const action=e.data?.type==='bayan-open'?openInbox:refreshInbox
 action().catch(()=>{})
})
setInterval(()=>{
 if(db&&!db.login&&!demo&&!document.hidden&&!dlg.open&&$('#bell'))refreshInbox().catch(()=>{})
},30000)
let batchId=''
const batchNow=()=>db.groups?.find(c=>c.id===batchId&&c.g===g)
const scoped=x=>x.g===g&&(!batchId||x.batch===batchId)
const dayKey=d=>batchId?batchId+':'+d:d
const rosterFor=item=>db.students.filter(s=>s.g===item.g&&(!item.recipients||item.recipients.includes(s.id)))
function batchPicker(gradeControl){
 const gradeField=gradeControl?'<label>الصف'+gradeControl+'</label>':''
 const single=gradeField?'<div class="batchbar classTools">'+gradeField+'</div>':''
 if(!staff()||![0,1,2,3,4,5,7,8,12].includes(page))return single
 const rows=(db.groups||[]).filter(x=>x.g===g)
 if(!rows.length&&!db.teacher)return single
 return '<div class="batchbar classTools">'+gradeField+'<label>المجموعة<select id="batchPicker"><option value="">الصف بالكامل</option>'+rows.map(x=>'<option value="'+x.id+'" '+(x.id===batchId?'selected':'')+'>'+esc(x.name)+' · '+x.members.length+' طلاب'+(db.isAdmin?' · '+esc(db.teachers.find(t=>t.id===x.owner)?.name):'')+'</option>').join('')+'</select></label>'+
 (db.teacher?'<div class="batchTools">'+'<button type="button" data-op="cohort" class="addGroup" aria-label="مجموعة جديدة" title="مجموعة جديدة">＋<span> مجموعة جديدة</span></button>'+(batchId?shareButton('group',batchNow())+(batchNow().readOnly?'':btn('تعديل المجموعة','cohort',batchId)):'')+'</div>':'')+'</div>'+
 (batchId?'<p class="muted">الحضور والشهرية والنشر هنا للمجموعة المختارة. إضافة حساب جديد تتم من الصف بالكامل.</p>':'')
}
function cohortForm(id){
 const c=db.groups.find(x=>x.id===id)
 const choices=db.students.filter(s=>s.g===g)
 modal(c?'تعديل المجموعة':'مجموعة جديدة · '+grades[g],(c?'':btn('توزيع تلقائي على مجموعات جديدة','autoGroups'))+'<form id="cohort"><input type="hidden" name="batch" value="'+(c?.id||'')+'">'+(db.isAdmin&&!c?ownerSelect():'')+
 '<label>اسم المجموعة<input required maxlength="70" name="name" value="'+esc(c?.name)+'" placeholder="السبت والثلاثاء · ٤ مساءً"></label>'+
 '<label>شهرية المجموعة بالجنيه<input name="fee" type="number" min="0" max="100000" value="'+(c?.fee??0)+'" '+(!db.billing?'readonly':'')+' required></label>'+
 '<h3>طلاب المجموعة</h3><p>تغييرات العضوية تنطبق على النشر القادم. يظل المحتوى السابق متاحًا لمن استلمه وقت النشر. تغيير الشهرية لا يغيّر شهرًا به حركة مسجلة.</p>'+
 list(choices,s=>'<label class="line"><input type="checkbox" name="members" value="'+s.id+'" '+(c?.members.includes(s.id)?'checked':'')+'>'+esc(s.name)+'</label>')+submit('حفظ المجموعة')+'</form>')
}
function balance(s,m=month,c=batchNow()){
 const key=c?c.id+':'+m:m,f=s.fees||{}
 const fee=f['due:'+key]??c?.fee??s.fee??0,paid=f[key]||0,cut=f['discount:'+key]||0
 return {key,fee,paid,cut,left:fee-paid-cut}
}
const transactions=s=>Object.entries(s.fees||{}).filter(([k])=>k.startsWith('txn:')).map(([,v])=>v)
const money=n=>n.toLocaleString('ar-EG')+' ج.م'
const kindName=t=>t.reversal?'عكس عملية':t.kind==='discount'?'خصم':t.kind==='adjustment'?'تسوية':'دفعة'
function ledger(){
 const c=batchNow(),people=db.students.filter(s=>s.g===g&&(!c||c.members.includes(s.id)||s.fees?.['due:'+c.id+':'+month]!==undefined))
 const sums=people.map(s=>balance(s)).reduce((a,x)=>({paid:a.paid+x.paid,left:a.left+x.left,cut:a.cut+x.cut}),{paid:0,left:0,cut:0})
 const costs=c&&db.isAdmin?db.expenses.filter(x=>x.batch===c.id&&x.month===month).reduce((sum,x)=>sum+x.amount,0):0
 const report=db.isAdmin?(c?row('مصروفات المجموعة',money(costs))+row('قبل الأجور والمصروفات العامة',money(sums.paid-costs)):'')+btn('تقرير المنصة والمصروفات','statement')+(!demo?primary('المركز المالي','finance')+btn('حسابات المعلمين الشهرية','schoolPayroll'):''):''
 return card('شهرية '+esc(c?.name||grades[g]),'<label>شهر الاستحقاق<input id="month" type="month" value="'+month+'"></label>'+
 '<p>حساب الصف العام مستقل عن حسابات المجموعات. سجّل الاشتراك في مكان واحد فقط. أدخل قيمة الدفعة الجديدة عند التحصيل.</p>'+
 '<div class="ledgerstats">'+[['المحصّل',sums.paid],['المتبقي',sums.left],['الخصومات',sums.cut]].map(([k,v])=>'<div>'+k+'<strong>'+money(v)+'</strong></div>').join('')+'</div>'+collectionChart(people,sums)+report+
 btn('تصدير CSV','csv')+list(people,s=>{
 const b=balance(s)
 return row('<b>'+esc(s.name)+'</b><br>مدفوع '+money(b.paid)+' · متبقي '+money(b.left)+(b.cut?' · خصم '+money(b.cut):''),
 (db.office?.fees===1?tag('عرض فقط'):b.left&&(!c||c.members.includes(s.id))?primary('دفعة','installment',s.id)+btn('خصم','discount',s.id):tag(b.left?'عضو سابق':'مكتمل'))+btn('السجل والإيصالات','ledger',s.id))
 }))
}
function moneyForm(op,id){
 const s=student(id),expense=op==='expense',max=expense?10000000:balance(s).left
 modal(expense?'مصروف للمنصة':(op==='discount'?'خصم · ':'دفعة جديدة · ')+s.name,'<form id="'+op+'"><input type="hidden" name="ref" value="'+crypto.randomUUID()+'">'+
 (expense?'<label>نوع المصروف<select name="batch"><option value="">عام للمنصة</option>'+db.groups.filter(x=>x.g===g).map(x=>'<option value="'+x.id+'" '+(batchId===x.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label><label>البيان<input required name="title" maxlength="150"></label>':'<input type="hidden" name="id" value="'+s.id+'"><p>'+esc(batchNow()?.name||grades[g])+' · متبقي '+money(max)+'</p>')+
 (op==='discount'&&db.isAdmin?'<label>كود دعوة صاحب الخصم (اختياري)<input name="invite" pattern="[a-fA-F0-9]{10}" maxlength="10"></label>':'')+
 '<label>المبلغ بالجنيه · '+month+'<input required type="number" min="1" max="'+max+'" name="amount"></label>'+submit('تأكيد التسجيل')+'</form>')
}
function historyMoney(id){
 const s=student(id),tx=transactions(s).filter(t=>t.key===balance(s).key).sort((a,b)=>b.no-a.no)
 const opening=balance(s).paid-tx.reduce((n,t)=>n+(t.kind==='discount'?0:t.amount),0)
 modal('سجل '+s.name+' · '+month,(opening?row('مدفوع سابق قبل تفعيل الإيصالات',money(opening)):'')+list(tx,t=>row(kindName(t)+(t.invite?' · دعوة '+esc(t.invite):'')+' #'+t.no+' · '+money(t.amount)+'<br>'+date(t.at)+' · '+esc(t.actor),
 btn('الإيصال','voucher',id+':'+t.ref)+(db.isAdmin&&!t.reversal&&!tx.some(x=>x.reversal===t.ref)?btn('عكس القيد','cancelPayment',id+':'+t.ref):''))))
}
function voucher(id,ref){
 const s=student(id),all=transactions(s),t=all.find(x=>x.ref===ref)
 if(!t)return
 modal('بيان · إيصال رقم '+t.no,card(esc(s.name),row('الصف',esc(grades[s.g]))+row('الاشتراك',esc(t.group||'عام'))+row('الشهر',t.month)+row(kindName(t),money(t.amount))+row('المتبقي وقت التسجيل',money(t.balance))+row('سجّلها',esc(t.actor))+row('التوقيت',date(t.at))+
 (all.some(x=>x.reversal===ref)?tag('تم عكس هذا القيد'):'')+(t.reversal?tag('مرتبط بالإيصال '+all.find(x=>x.ref===t.reversal)?.no):''))+primary('طباعة أو حفظ PDF','print'))
}
function statement(){
 const expenses=db.expenses.filter(x=>x.month===month),spent=expenses.reduce((n,x)=>n+x.amount,0)
 const income=monthlyIncome(month)
 modal('تقرير كل الصفوف والمجموعات · '+month,row('التحصيل عن الشهر',money(income))+row('المصروفات',money(spent))+row('قبل أجور المعلمين',money(income-spent))+
 primary('إضافة مصروف','expense')+btn('تقرير السنة','annual')+btn('طباعة','print')+
 list(expenses,t=>row(esc(t.title)+(t.batch?' · '+esc(db.groups.find(c=>c.id===t.batch)?.name||'مجموعة سابقة'):'')+' · '+date(t.at),money(t.amount)+(!t.reversal&&!expenses.some(x=>x.reversal===t.id)?btn('عكس المصروف','reverseExpense',t.id):''))))
}
function exportFees(){
 const safe=v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"'
 const lines=[['الطالب','الاشتراك','الشهر','المطلوب','الدفع','الخصم','المتبقي'],...db.students.filter(s=>s.g===g&&(!batchId||batchNow().members.includes(s.id)||s.fees['due:'+batchId+':'+month]!==undefined)).map(s=>{
 const {fee,paid,cut,left}=balance(s);return [s.name,batchNow()?.name||grades[g],month,fee,paid,cut,left]})]
 const a=document.createElement('a')
 a.download='Bayan-'+month+'.csv'
 a.href=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(r=>r.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}

function monthlyIncome(m){
 return db.students.reduce((n,s)=>n+Object.entries(s.fees).filter(([k,v])=>typeof v==='number'&&(k===m||/^[a-f0-9-]{36}:/.test(k)&&k.endsWith(':'+m))).reduce((a,[,v])=>a+v,0),0)
}
function annual(){
 const year=month.slice(0,4)
 const series=Array.from({length:12},(_,i)=>{
 const m=year+'-'+String(i+1).padStart(2,'0')
 const paid=monthlyIncome(m),spent=db.expenses.filter(t=>t.month===m).reduce((a,x)=>a+x.amount,0)
 return {m,paid,spent}
 })
 const paid=series.reduce((n,x)=>n+x.paid,0),spent=series.reduce((n,x)=>n+x.spent,0)
 modal('حصيلة '+year+' حسب شهر الاستحقاق',row('إجمالي التحصيل',money(paid))+row('المصروفات',money(spent))+row('قبل أجور المعلمين',money(paid-spent))+btn('طباعة أو حفظ PDF','print')+list(series,x=>row(x.m+' · تحصيل '+money(x.paid)+' · مصروفات '+money(x.spent),tag(money(x.paid-x.spent)))))
}

let chosenChild=''
function guardianAdmin(){
 return card('أولياء الأمور',primary('＋ حساب ولي أمر','guardian')+'<p>اختر الأبناء بنفسك بعد التأكد من صلة ولي الأمر بهم. كل حساب للمتابعة فقط.</p>'+
 list(db.guardians||[],a=>row('<b>'+esc(a.name)+'</b> · '+esc(a.username)+'<br>'+a.children.map(id=>esc(student(id)?.name)).join('، '),tag(a.disabled?'موقوف':'نشط')+btn('تعديل الربط والحساب','guardian',a.id))))
}
function guardianForm(id){
 const a=(db.guardians||[]).find(x=>x.id===id)
 if(!a&&!db.students.length){modal('حساب ولي أمر','أضف الطالب أولًا من صفحة الطلاب.');return}
 modal(a?'ربط الأبناء وإدارة الحساب':'حساب ولي أمر','<form id="guardian"><input type="hidden" name="member" value="'+id+'"><label>اسم ولي الأمر<input name="name" required maxlength="70" value="'+esc(a?.name)+'"></label><label>اسم الدخول<input name="username" required autocomplete="off" minlength="3" maxlength="48" value="'+esc(a?.username)+'" '+(a?'readonly':'')+'></label><h3>الأبناء المرتبطون</h3><input type="search" id="findChild" placeholder="بحث بالاسم أو الصف أو اسم الدخول"><div class="relations">'+
 db.students.filter(x=>db.isAdmin||db.familyAccess.linkable.includes(x.id)).map(x=>'<label><input type="checkbox" name="children" value="'+x.id+'" '+(a?.children.includes(x.id)?'checked':'')+'>'+esc(x.name)+' · '+grades[x.g]+' · '+esc(x.username||x.id.slice(0,6))+(x.disabled?' · موقوف':'')+'</label>').join('')+'</div>'+(db.isAdmin?actions(a&&!a.disabled):'<button value="rotate" class="primary">إنشاء الحساب وتوليد كلمة المرور</button>')+'</form>')
}
function reportCards(r){
 const i=insights(r)
 const stat=(label,v)=>'<div>'+label+'<strong>'+esc(v)+'</strong></div>'
 return '<div class="ledgerstats">'+stat('متوسط الامتحانات',i.mean===null?'لم يُصحّح بعد':i.mean+'٪')+stat('واجبات متأخرة',i.missed)+(r.days.length?stat('غياب دون عذر',i.absent):'')+'</div>'+
 (i.change!==null?'<p>متوسط آخر ٣ امتحانات مقارنة بالثلاثة السابقة · '+(i.change>0?'زيادة ':i.change<0?'انخفاض ':'ثابت ')+Math.abs(i.change)+' نقطة مئوية</p>':'')+
 (i.tips.length?card('نقاط للمتابعة',i.tips.map(t=>'<p>'+esc(t)+'</p>').join('')):'')+
 (r.readings?.length?card('تدريبات القراءة',list(r.readings,x=>row(esc(x.title)+' · '+date(x.at)+'<br><small>'+(x.automatic?'مطابقة كلمات تقديرية':'تقييم ذاتي')+' · للمراجعة '+(x.total-x.matched)+' كلمات</small>',tag(x.matched+' من '+x.total)))):'')+
 card('الامتحانات والدرجات',list(r.attempts,x=>row('<b>'+esc(x.title)+'</b> · '+esc(x.subject)+'<br><small>'+date(x.at)+(x.auto?' · تسليم تلقائي':'')+'</small><p>'+esc(x.feedback)+'</p>',tag(x.pending?'بانتظار التصحيح':x.score+' / '+x.total))))+
 card('امتحانات لم تُسلّم',list(r.openExams,x=>row(esc(x.title)+' · '+x.minutes+' دقيقة',tag(x.status))))+
 card('الواجبات والتسليمات',list(r.tasks,x=>row('<b>'+esc(x.title)+'</b><br>'+esc(x.text)+'<br><small>الموعد · '+date(x.deadline)+(x.at?'<br>تم التسليم · '+date(x.at):'')+'</small><p>'+esc(x.comment)+'</p>',tag(x.submitted?(x.score===undefined?'تم التسليم · قيد التصحيح':x.score+' / 100'):x.deadline<Date.now()?'فات الموعد':'مطلوب'))))+
 card('المواعيد القادمة',list(r.slots,x=>row(esc(x.title)+' · '+esc(x.place),esc(x.when.replace('T',' ')))))+
 (r.days.length||db.guardian?card('الحضور والغياب',list(r.days,x=>row(esc(x.date)+' · '+esc(x.group),tag(x.status)))):'')+
 (r.charges.length?card('شهرية '+day().slice(0,7),list(r.charges,x=>row(esc(x.title)+' · مدفوع '+money(x.paid)+(x.cut?' · خصم '+money(x.cut):''),tag('متبقي '+money(x.left))))):'')
}
function familyHome(){
 const c=db.children.find(x=>x.id===chosenChild)||db.children[0]
 chosenChild=c?.id||''
 app.innerHTML='<main class="family"><div class="familybar">'+brand+bell()+btn('★ المفضلة','quickMenu')+btn(page===20?'تقرير الابن':'الشكاوى','familyTickets')+btn('تحديث','refresh')+btn('خروج','logout')+'</div>'+
 (db.children.length>1?'<nav class="siblings" aria-label="أبنائي">'+db.children.map(x=>btn(esc(x.name)+' · '+grades[x.g],'child',x.id,x===c?'primary':'')).join('')+'</nav>':'')+
 (c?'<header><div><small>متابعة ولي الأمر · '+grades[c.g]+'</small><h1>'+esc(c.name)+'</h1></div>'+guideLink(page===20?20:0,db)+btn('طباعة التقرير','print')+'</header>'+(page===20?complaintsPage(db,c.id,c.g):familySummary(c)+weekly(c)+(demo?'':btn('مواعيد المعلم','desk'))+reportCards(c)):card('متابعة الأبناء','لا يوجد ابن نشط مرتبط بالحساب حاليًا. راجع الإدارة.'))+'</main>'
}
function progressReport(id){
 const s=student(id)
 const r=learningReport(db,s)
 if(!can('pay'))r.charges=[]
 modal('تقرير · '+s.name,btn('طباعة أو حفظ PDF','print')+reportCards(r))
}
function reportPage(){
 if(!staff())return practicePlan(pupils()[0])+reportCards({...learningReport(db,pupils()[0]),charges:[]})
 const entries=pupils().map(s=>{
  const report=learningReport(db,s)
  return {s,i:insights(report),reasons:riskSignals(report)}
 })
 const priority=entries.filter(x=>x.reasons.length).sort((a,b)=>b.reasons.length-a.reasons.length)
 const focus='<details data-followup><summary>أولوية المتابعة · '+priority.length+'</summary>'+
  (priority.length?list(priority,({s,reasons})=>row('<b>'+esc(s.name)+'</b><br>'+reasons.map(esc).join('<br>'),btn('راجع التقرير','progress',s.id))):'<p>لا توجد مؤشرات متكررة في البيانات المتاحة لهذا الصف.</p>')+'</details>'
 const bands=can('grade')?'<details><summary>مجموعات تدريب مقترحة</summary><p>حسب متوسط الاختبارات المصححة فقط. لا تتغير مجموعات الحضور.</p>'+['تأسيس · أقل من ٥٠٪','تثبيت · من ٥٠ إلى أقل من ٨٠٪','تحدٍّ · ٨٠٪ فأكثر'].map((title,k)=>{
  const names=entries.filter(({i})=>i.mean!=null&&(i.mean<50?0:i.mean<80?1:2)===k).map(x=>esc(x.s.name))
  return names.length?'<p><b>'+title+'</b><br>'+names.join('، ')+'</p>':''
 }).join('')+'</details>':''
 return card('متابعة '+grades[g],focus+bands+list(entries,({s,i})=>{
 return row('<b>'+esc(s.name)+'</b><br>متوسط الدرجات · '+(i.mean===null?'—':i.mean+'٪')+' · واجبات متأخرة '+i.missed+' · غياب '+i.absent,btn('التقرير','progress',s.id))
 }))
}
function linksPanel(){
 const r=db.familyAccess
 if(!r?.linkable)return ''
 const choices=db.students.filter(s=>s.g===g&&r.linkable.includes(s.id)&&(!batchId||batchNow().members.includes(s.id)))
 const requests=r.requests.filter(x=>choices.some(s=>s.id===x.student))
 return card('ربط ولي الأمر',choices.length?(db.faculty?btn('＋ ولي أمر جديد','guardian'):'')+'<p>'+(db.faculty?'تحقّق من صلة ولي الأمر بالطالب قبل الربط. فك الربط متاح للأدمن.':'يحتاج كل طلب إلى موافقة المعلم الحالي.')+'</p>'+primary(db.faculty?'ربط حساب موجود':'إرسال طلب ربط','familyLink')+
 (requests.length?list(requests,x=>row(esc(student(x.student)?.name)+' ← '+esc(x.name||x.login)+' · '+esc(x.login)+'<br><small>'+esc(x.helper)+' · '+date(x.at)+'</small>',db.faculty?btn('موافقة','approveFamily',x.id)+btn('رفض','denyFamily',x.id):tag(({waiting:'بانتظار المعلم',approved:'تمت الموافقة',denied:'مرفوض',linked:'تم الربط',cancelled:'ألغته الإدارة'})[x.status]))):''):'لا يوجد طلاب مرتبطون بتكليفك في هذا الصف.')
}
function linkForm(){
 modal('ربط ولي الأمر','<form id="linkFamily"><label>الطالب<select name="id" required>'+pupils().filter(s=>db.familyAccess.linkable.includes(s.id)).map(s=>'<option value="'+s.id+'">'+esc(s.name)+' · '+grades[s.g]+'</option>').join('')+'</select></label><label>اسم دخول ولي الأمر الذي أنشأه الأدمن<input required name="parentLogin" autocomplete="off" maxlength="48"></label><p>الربط يتيح متابعة درجات الطالب وحضوره وواجباته وشهريته في جميع مواده.</p>'+submit(db.faculty?'تأكيد الربط':'إرسال للمعلم')+'</form>')
}
function bankPage(){
 const pool=db.bank.filter(x=>x.g===g&&!x.archived)
 return card('بنك أسئلة المراجعة · '+grades[g],primary('＋ سؤال جديد','newQuestion')+btn('إنشاء امتحان من البنك','bankExam')+btn('طباعة الأسئلة','print')+
 '<div class="bankFilters"><input id="bankQuery" placeholder="بحث في السؤال أو الوحدة"><select id="bankLevel" aria-label="الصعوبة"><option value="">كل المستويات</option><option>سهل</option><option>متوسط</option><option>متقدم</option></select><select id="bankTerm" aria-label="الترم"><option value="">الترمان</option><option value="1">الترم الأول</option><option value="2">الترم الثاني</option></select></div>'+
 list(pool,q=>'<div class="bankLine" data-level="'+q.level+'" data-term="'+q.term+'">'+row('<b>'+esc(q.text)+'</b><br>'+esc(q.subject)+' · '+esc(q.unit)+' · ترم '+q.term+' · '+q.level+'<br>'+esc(q.options.join(' / '))+(q.options.length?'<span class="answerKey"><br>الإجابة الصحيحة · '+esc(q.options[q.key])+'</span>':' · مقالي'),shareButton('bank',q)+(q.readOnly?'':btn('أرشفة','archiveQuestion',q.id)))+'</div>'))+
 '<div class="bankArchive">'+card('الأرشيف',list(db.bank.filter(x=>x.g===g&&x.archived),q=>row(esc(q.text),shareButton('bank',q)+(q.readOnly?'':btn('استعادة','archiveQuestion',q.id)))))+'</div>'
}
function filterBank(){
 for(const el of document.querySelectorAll('.bankLine'))el.hidden=!el.textContent.includes($('#bankQuery').value.trim())||!!$('#bankLevel').value&&el.dataset.level!==$('#bankLevel').value||!!$('#bankTerm').value&&el.dataset.term!==$('#bankTerm').value
}
function newQuestion(){
 modal('إضافة لبنك الأسئلة','<form id="bank">'+(db.isAdmin?ownerSelect():'')+'<label>الوحدة أو الدرس<input required maxlength="100" name="unit"></label><label>الترم<select name="term"><option value="1">الأول</option><option value="2">الثاني</option></select></label><label>الصعوبة<select name="level"><option>سهل</option><option selected>متوسط</option><option>متقدم</option></select></label><label>نوع السؤال<select id="questionType"><option value="choice">اختيار من متعدد</option><option value="essay">مقالي</option></select></label><div id="questions"></div>'+submit('حفظ السؤال')+'</form>')
 $('#bank [name=term]').value=String(currentTerm())
 question(false)
 $('#questions [data-op=remove]').remove()
}
function bankPick(){
 const batch=batchNow()
 const pool=db.bank.filter(q=>q.g===g&&!q.archived&&(!batch||q.owner===batch.owner))
 modal('اختيار أسئلة الامتحان','<form id="pick">'+(db.isAdmin&&!batch?ownerSelect():'')+'<div class="bankFilters"><input id="bankQuery" placeholder="بحث بالوحدة أو السؤال"><select id="bankLevel"><option value="">كل المستويات</option><option>سهل</option><option>متوسط</option><option>متقدم</option></select><select id="bankTerm"><option value="">الترمان</option><option value="1">الأول</option><option value="2">الثاني</option></select></div><div class="relations">'+
 list(pool,q=>'<label class="bankLine" data-level="'+q.level+'" data-term="'+q.term+'" data-owner="'+q.owner+'"><input type="checkbox" name="chosen" value="'+q.id+'">'+esc(q.unit)+' · '+esc(q.text)+' · '+q.level+'</label>')+'</div><label>عدد الأسئلة العشوائية من النتائج الظاهرة<input id="randomCount" type="number" min="1" max="50" value="5"></label>'+btn('اختيار عشوائي','sample')+submit('مراجعة الأسئلة قبل النشر')+'</form>')
 filterPick()
}
function filterPick(){
 filterBank()
 const owner=$('#pick [name=owner]')?.value
 for(const x of document.querySelectorAll('#pick .bankLine')){
 if(owner&&x.dataset.owner!==owner)x.hidden=true
 if(x.hidden)x.querySelector('input').checked=false
 }
}
function buildFromBank(data){
 const items=data.getAll('chosen').map(id=>db.bank.find(q=>q.id===id))
 if(!items.length||items.length>50)throw Error('اختر من سؤال واحد إلى ٥٠ سؤالًا')
 dlg.close();dlg.innerHTML=''
 examForm(data.get('source')||'','final',items[0].owner)
 $('#questions').innerHTML=''
 if($('#exam [name=owner]'))$('#exam [name=owner]').value=items[0].owner
 for(const q of items){
  question(!q.options.length)
  const f=$('#questions').lastElementChild
  f.querySelector('textarea').value=q.text
  f.querySelectorAll('input').forEach((v,i)=>v.value=q.options[i])
  if(q.options.length)f.querySelector('select').value=String(q.key)
 }
}
let manualTerm=0
function examTopics(e){
 const ids=e.lesson?[e.lesson]:e.coverage||[]
 const titles=ids.map(id=>db.lessons.find(l=>l.id===id)?.title).filter(Boolean)
 return titles.length?' · '+esc(titles.join('، ')):''
}
function examForm(id,kind='final',fixedOwner=''){
 const source=id&&db.lessons.find(x=>x.id===id)
 if(source){batchId=source.batch||batchId;render();kind='lesson';fixedOwner=source.owner||'F'}
 const owner=db.isAdmin&&!batchId?(fixedOwner?'<input type="hidden" name="owner" value="'+esc(fixedOwner)+'">':ownerSelect()):''
 modal('إنشاء امتحان','<form id="exam">'+owner+
 '<label>نوع الامتحان<select name="kind"><option value="lesson">درس أو مراجعة محددة</option><option value="comprehensive">شامل من عدة دروس</option><option value="final">امتحان نهائي</option></select></label><div id="coverage"></div><details><summary>جدولة الدخول بتوقيت جهازك</summary><label>فتح الامتحان<input type="datetime-local" name="opens"></label><label>آخر موعد لبدء محاولة جديدة<input type="datetime-local" name="lastEntry"></label><small>من بدأ بالفعل يحتفظ بمدة الامتحان كاملة.</small></details><label><input name="shuffle" type="checkbox"> نماذج A وB وC بترتيب عشوائي ثابت للأسئلة والاختيارات</label><label>العنوان<input required name="title"></label><label>المدة بالدقائق<input type="number" name="minutes" required min="1" max="240" value="30"></label><div id="questions"></div><div class="actions">'+btn('＋ اختيار','choice')+btn('＋ مقالي','written')+submit('نشر الامتحان')+'</div></form>')
 const type=$('#exam [name=kind]'),teacher=$('#exam [name=owner]')
 type.value=kind
 function refreshTopics(){
  const pool=lessons().filter(l=>(!teacher||(l.owner||'F')===teacher.value)&&(!l.batch||l.batch===batchId))
  const title=l=>esc((l.review?'مراجعة · ':'')+l.title)
  const single=type.value==='lesson',multi=type.value==='comprehensive'
  const ready=multi?pool.length>=2:!single||pool.length>0
  $('#exam button.primary').disabled=!ready
  $('#coverage').innerHTML=!ready?'<p role="status">أضف '+(multi?'درسين على الأقل':'درسًا أو مراجعة')+' لهذا الصف أولًا. لدروس مجموعة محددة اختر المجموعة من صفحة الامتحانات.</p>':
   single?'<label>الدرس أو المراجعة<select required name="lesson"><option value="">اختر الدرس</option>'+pool.map(l=>'<option value="'+l.id+'" '+(l.id===id?'selected':'')+'>'+title(l)+'</option>').join('')+'</select></label>':
   multi?'<p>حدد درسين أو أكثر للشامل</p><div class="relations">'+pool.map(l=>'<label class="bankLine"><input type="checkbox" name="coverage" value="'+l.id+'">'+title(l)+'</label>').join('')+'</div>':''
 }
 type.onchange=refreshTopics
 if(teacher)teacher.onchange=refreshTopics
 refreshTopics()
 question(false)
}

function securityPanel(){
 if(!db.isAdmin||demo||!db.security)return ''
 const s=db.security
 return card('حماية حساب الأدمن',row('التحقق بخطوتين',tag(s.enabled?'مفعّل':'غير مفعّل'))+
 (s.enabled?'<p>أكواد الاسترداد المتبقية · '+s.remaining+'</p>'+btn('إيقاف التحقق','mfaOff'):primary('ربط تطبيق المصادقة','mfaSetup'))+
 (s.sessions?.length?'<details><summary>جلسات الإدارة المسجّلة · '+s.sessions.length+'</summary>'+s.sessions.map(x=>row(esc(x.device)+' · '+date(x.at),x.current?tag('الحالية'):btn('إنهاء الجلسة','endSession',x.until))).join('')+'</details>':'')+
 btn('إنهاء كل جلسات الأدمن','revokeAdmin')+'<p>إنهاء الجلسات يتطلب تسجيل الدخول من جديد. لا تشارك رمز التطبيق أو أكواد الاسترداد.</p>')+
 (localStorage.getItem('bayan.hideHistory')?btn('إظهار سجل الحساب','showHistory'):historyPanel(s.history,date))
}
function adminConfirm(op){
 modal(op==='mfaSetup'?'ربط تطبيق المصادقة':op==='mfaOff'?'إيقاف التحقق بخطوتين':'إنهاء كل جلسات الأدمن','<form id="'+op+'"><label>كلمة مرور الأدمن الحالية<input type="password" autocomplete="current-password" name="old" required maxlength="128"></label>'+
 (db.security.enabled?'<label>رمز جديد من التطبيق أو كود استرداد<input name="otp" dir="ltr" autocomplete="one-time-code" required maxlength="24"></label>':'')+
 '<p>بعد تأكيد التغيير سيتم تسجيل خروج الأدمن من كل الأجهزة.</p>'+submit('متابعة')+'</form>')
}
async function configureAdmin(op,b){
 const result=await call({op,...b})
 if(result.login){
 db={login:true};dlg.close();dlg.replaceChildren();render()
 if(result.recovery)modal('احفظ أكواد الاسترداد الآن','<p>تم تفعيل التحقق بخطوتين. كل كود يُستخدم مرة واحدة. احفظها في مكان خاص وآمن خارج الجهاز. لن تظهر مرة أخرى.</p><pre dir="ltr">'+result.recovery.map(esc).join('\n')+'</pre>')
 else notify('سجّل الدخول من جديد')
 return
 }
 modal('تأكيد ربط التطبيق','<form id="mfaConfirm"><p>امسح الرمز بتطبيق مصادقة على جهازك خلال ٥ دقائق. لا ترسل صورته لأي شخص.</p><img width="240" height="240" alt="رمز ربط تطبيق المصادقة" src="'+esc(result.image)+'"><input type="hidden" name="ticket" value="'+esc(result.ticket)+'"><label>رمز التطبيق<input name="otp" inputmode="numeric" dir="ltr" autocomplete="one-time-code" required pattern="[0-9]{6}"></label>'+submit('تفعيل وإصدار أكواد الاسترداد')+'</form>')
}

function canStudy(){return allowStudy(db,Date.now()+clockSkew)}
function studyBox(){
 if(!canStudy())return '<p>مساعد المذاكرة متوقف أثناء الامتحان.</p>'
 if(!lessons().length)return ''
 return card('مساعد بيان · ابحث في شرح المدرس','<form id="studySearch"><label>ما الذي تريد مراجعته؟<input name="query" type="search" required maxlength="170" autocomplete="off" placeholder="مثلًا، ما الفرق بين الحال والتمييز؟"></label>'+submit('ابحث في الدروس')+'</form>'+
 '<small>يبحث داخل النص المنشور في الدروس والمراجعات على جهازك. للبحث في PDF افتح أدوات الملف من بطاقة الدرس.</small><div id="studyHits" aria-live="polite"></div>')
}
function studySearch(q){
 if(!canStudy())return
 const hits=studyIndex(lessons())(q)
 $('#studyHits').innerHTML=hits.length?hits.map(({item})=>row('<b>'+esc(item.title)+'</b> · '+esc(item.subject)+'<p class="paper">'+esc(excerpts(item.title,item.text,q,2).join(' '))+'</p>',btn('المصدر والملخص','extract',item.id))).join(''):'<p>لم أجد شرحًا قريبًا. جرّب اسم الدرس أو كلمة من المنهج.</p>'
}
function extract(id){
 const l=lessons().find(x=>x.id===id)
 if(!l||!canStudy())return
 const body=excerpts(l.title,l.text)
 const sources='<details><summary>عرض النص الأصلي</summary><p class="paper">'+esc(l.text)+'</p></details>'
 const suggest=can('grade')?btn('اقتراح أسئلة من البنك','suggestBank',id):''
 modal(l.title,tag('من شرح المدرس · '+grades[l.g])+'<ol>'+body.map(x=>'<li class="paper">'+esc(x)+'</li>').join('')+'</ol>'+sources+suggest+btn('طباعة','print'))
}
function suggestBank(id,parsed){
 const lesson=lessons().find(x=>x.id===id)
 if(!can('grade')||!lesson)return
 const pool=db.bank.filter(q=>!q.archived&&q.g===lesson.g&&q.owner===(lesson.owner||'F')).map(q=>({...q,title:q.unit}))
 const hits=studyIndex(pool)(lesson.title+' '+lesson.title+' '+lesson.text+' '+(parsed?.text||''),10)
 if(!hits.length){modal('اقتراح أسئلة','لا توجد أسئلة قريبة لهذا المدرس في بنك الصف. أضف أسئلة بنفس اسم الوحدة أولًا.');return}
 modal('أسئلة مقترحة · '+lesson.title,(parsed?'<p>مطابقة مع بنك الأسئلة باستخدام نص من '+parsed.pages+' صفحة من أصل '+parsed.total+' بحد ٤٠ ألف حرف.</p>':'')+'<form id="suggested"><input type="hidden" name="source" value="'+id+'"><p>راجع الأسئلة وحدد المناسب منها. لن يُنشر شيء قبل تأكيدك.</p>'+
 list(hits,({item:q})=>'<label class="bankLine"><input name="chosen" type="checkbox" value="'+q.id+'">'+esc(q.text)+' · '+esc(q.level)+' · ترم '+q.term+'</label>')+
 submit('فتح مسودة الامتحان')+'</form>')
}
function practicePlan(s){
 if(!canStudy())return ''
 const byTeacher=new Map()
 const available=lessons()
 const picks=reviewPriorities(exams(),s,e=>{
  const owner=e.owner||'F'
  if(!byTeacher.has(owner)){
   const items=available.filter(l=>(l.owner||'F')===owner)
   byTeacher.set(owner,{items,search:items.length?studyIndex(items):null})
  }
  const {items,search}=byTeacher.get(owner)
  return e.lesson?items.find(l=>l.id===e.lesson):search?.(e.title,1)[0]?.item
 })
 if(!picks.length)return ''
 return card('خطة مراجعة مقترحة','<p>رتّبنا الدروس حسب إجاباتك، مع وزن أكبر للاختبارات الأحدث. يخرج الدرس من الخطة لما تحقق ٧٠٪ أو أكثر في آخر اختبار مصحّح له.</p>'+list(picks,({e,match,score,n})=>row(esc(e.title)+' · '+tag(score+' / '+n),btn('راجع '+esc(match.title),'extract',match.id))))

}

async function watchHealth(){
 const el=$('#watch')
 if(!el||!db?.isAdmin||document.hidden)return
 const start=performance.now()
 try{
  const v=await call({op:'watch'})
  el.textContent=(v.local?'قاعدة محلية · فحص النسخ متاح على السحابة':(v.healthy?'النسخة سليمة':'تنبيه · راجع النسخة الاحتياطية')+' · '+date(v.at))+(v.tested?' · استعادة تجريبية '+(v.drill?'ناجحة':'فشلت')+' · '+date(v.tested):'')+' · استجابة '+Math.round(performance.now()-start)+' مللي ثانية'
  if(!v.local&&!v.healthy)el.textContent+=v.tested&&!v.drill?' · تعذّرت الاستعادة. راجع سجل الفحص قبل الاعتماد على النسخة.':' · تحقق من توقيت النسخ وسلامة الملفات.'
  if(performance.now()-start>3000)el.textContent+=' · استجابة بطيئة، اختبر الاتصال مرة أخرى.'
  el.classList.toggle('error',!v.local&&!v.healthy)
 }catch{el.textContent='تعذر فحص الخدمة. تحقق من الاتصال ومن آخر نسخة.';el.classList.add('error')}
}
setInterval(watchHealth,120000)

boot()
