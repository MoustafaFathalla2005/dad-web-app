import {esc} from '../../shared/html.js'
import {times} from './landing.js'
const statuses={new:'جديد',contacted:'تم التواصل',confirmed:'حجز مؤكد',closed:'مغلق'}
export function admissionsPanel(){
 return '<section class="card"><h2>طلبات الانضمام</h2><p>طلبات كل الصفوف المتاحة لك. تأكيد الحجز هنا لا ينشئ حسابًا ولا يسجّل دفعة.</p><button data-op="loadRequests">تحديث الطلبات</button><div id="requests" aria-live="polite">جارٍ التحميل…</div></section>'
}
import {channelStats} from './analytics.js'
function lifecycle(x,db){
 const r=x.progress
 if(!db.isAdmin||!r||(!r.id&&x.state!=='confirmed'))return ''
 const message=encodeURIComponent('تم تجهيز حسابك على منصة بيان. تواصل مع الإدارة لاستلام بيانات الدخول بشكل خاص. لا ترسل كلمة المرور في المحادثات. https://bayan-arabic-school.vercel.app/')
 const drafts=r.name&&x.state==='confirmed'?'<p>راجع المستلم قبل الإرسال · <a target="_blank" rel="noopener noreferrer" href="https://wa.me/2'+esc(x.phone)+'?text='+message+'">رسالة قبول واتساب</a> · <a target="_blank" rel="noopener noreferrer" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to='+encodeURIComponent(x.email||'')+'&amp;su=Bayan&amp;body='+message+'">مراجعة مسودة Gmail</a></p>':''
 const options=db.students.filter(s=>s.g===x.grade).map(s=>'<option value="'+esc(s.id)+'" '+(s.id===r.id?'selected':'')+'>'+esc(s.name)+' · '+esc(s.username||s.id.slice(-5))+'</option>').join('')
 return '<details><summary>متابعة التسجيل · '+esc(r.name||'ربط بحساب طالب')+'</summary>'+
 (!r.id?'<button type="button" data-op="approveSeat" data-email="'+esc(x.email||'')+'" data-id="'+esc(x.id)+'" data-grade="'+x.grade+'" data-name="'+esc(x.name)+'">موافقة وإنشاء حساب</button>':'')+
 drafts+(r.name?'<p>حضور مسجل · '+(r.attended?'نعم':'لم يسجل')+' · أول شهر مدفوع '+esc(r.first||'غير مسجل')+' · عدد الشهور المدفوعة '+r.months+'</p>':'')+
 '<small>الإدارة فقط · مؤشرات الحساب من شهر الطلب لكل الاشتراكات. الربط لا يمنح صلاحيات أو يغيّر الأرصدة.</small>'+
 '<form class="admissionLink"><input type="hidden" name="item" value="'+esc(x.id)+'"><input type="hidden" name="prior" value="'+esc(r.id)+'"><label>طالب في نفس الصف<select name="student"><option value="">بدون ربط</option>'+options+'</select></label><button>حفظ الربط</button></form></details>'
}
export function paintQueue(target,requests,db,grades){
 const contacts=new Map()
 for(const r of requests)contacts.set(r.phone,(contacts.get(r.phone)||0)+1)
 const rows=requests.map(x=>{
  const teacher=db.isAdmin?db.teachers.find(t=>t.id===x.owner)?.name:db.instructor
  return `<article class="ticket" data-stage="${x.state}"><strong>${esc(x.name)} · ${grades[x.grade]}</strong>
   <p>${esc(teacher||'معلم سابق')} · ${times[x.time]} · ${new Date(x.created).toLocaleString('ar-EG')}</p>
   ${x.referral?'<p>دعوة · '+esc(x.referral)+'</p>':''}
   ${db.isAdmin?'<div class="leadInfo">'+(x.email?'<bdi>'+esc(x.email)+'</bdi>':'بدون بريد')+(x.photo&&/^[a-zA-Z0-9_-]{20,100}$/.test(x.photo)?' · <a target="_blank" rel="noopener noreferrer" href="https://drive.google.com/file/d/'+x.photo+'/view">الصورة الخاصة ↗</a>':'')+(contacts.get(x.phone)>1?'<p>رقم مستخدم في أكثر من طلب. راجع الاسم والصف قبل الربط بحساب موجود، فقد يكون لإخوة.</p>':'')+'<p>الاستفسار ← '+statuses[x.state]+' · '+(x.progress?.first?'أول دفعة مسجلة':x.progress?.attended?'حضر ولم تُسجّل دفعة':x.progress?.id?'حساب مرتبط':'بانتظار الربط')+'</p></div>':''}
   <a dir="ltr" href="tel:${esc(x.phone)}">${esc(x.phone)}</a> · <a href="https://wa.me/2${esc(x.phone)}" target="_blank" rel="noopener noreferrer">واتساب</a>
   <form class="admissionStatus"><input type="hidden" name="item" value="${esc(x.id)}"><input type="hidden" name="previous" value="${x.state}">
   <label>حالة الطلب<select name="state">${Object.entries(statuses).map(([value,label])=>'<option value="'+value+'" '+(value===x.state?'selected':'')+'>'+label+'</option>').join('')}</select></label>
   <label class="visitTime" ${x.state==='confirmed'?'':'hidden'}>موعد الحصة بتوقيت جهازك<input type="datetime-local" name="slot" value="${x.slot?new Date(x.slot-new Date(x.slot).getTimezoneOffset()*60000).toISOString().slice(0,16):''}"></label>
   <button class="primary">حفظ الحالة</button></form>${lifecycle(x,db)}</article>`
 })
 const referrals=requests.filter(x=>x.referral)
 const confirmed=xs=>xs.filter(x=>x.state==='confirmed').length
 target.innerHTML=rows.length?'<p>من الطلبات المعروضة · '+rows.length+' طلبًا · '+confirmed(requests)+' مؤكد · '+referrals.length+' بدعوة منها '+confirmed(referrals)+' مؤكدة · '+(rows.length-referrals.length)+' دون رمز دعوة</p>'+rows.join(''):'<p>لا توجد طلبات حاليًا.</p>'
 if(rows.length)target.insertAdjacentHTML('afterbegin','<details class="ticket"><summary>مصادر الحجز ونسبة التأكيد</summary><p>الحالة الحالية للطلبات المعروضة حسب إجابة صاحب الطلب. الحجز المؤكد لا يعني سداد الرسوم.</p>'+channelStats(requests).map(x=>'<p>'+x.label+' · '+x.confirmed+' من '+x.total+' مؤكد · '+x.ratio+'٪'+(db.isAdmin?' · مرتبط '+x.linked+' · دفع '+x.paid+' · أكثر من شهر '+x.repeat:'')+'</p>').join('')+'</details>')
 if(rows.length){
  target.insertAdjacentHTML('afterbegin','<label>عرض الطلبات<select id="queueStage"><option value="">كل الحالات</option>'+Object.entries(statuses).map(([value,label])=>'<option value="'+value+'">'+label+' ('+requests.filter(x=>x.state===value).length+')</option>').join('')+'</select></label><small>الفلتر يغيّر القائمة فقط. الإحصائيات لكل الطلبات المتاحة.</small>')
  target.querySelector('#queueStage').onchange=e=>{
   for(const item of target.querySelectorAll('article[data-stage]'))item.hidden=!!e.target.value&&item.dataset.stage!==e.target.value
  }
 }
 if(rows.length&&db.isAdmin){
  const linked=requests.map(x=>x.progress).filter(r=>r?.name)
  target.insertAdjacentHTML('afterbegin','<p class="paper">حسابات مرتبطة '+linked.length+' · حضروا '+linked.filter(r=>r.attended).length+' · دفعوا '+linked.filter(r=>r.first).length+' · دفعوا لأكثر من شهر '+linked.filter(r=>r.months>1).length+'</p>')
 }
 target.onchange=({target:input})=>{
  if(input.name==='state')input.form.querySelector('.visitTime').hidden=input.value!=='confirmed'
 }
}
export function updateBadge(n){
 const badge=document.querySelector('#requestCount')
 if(!badge)return
 badge.textContent=n?String(n):''
 badge.hidden=!n
 for(const chip of document.querySelectorAll('.rail .queueBadge')){
  chip.hidden=!n
  chip.textContent=badge.textContent
  chip.setAttribute('aria-label','طلبات جديدة '+n)
 }
}
