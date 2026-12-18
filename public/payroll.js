import {describe,fields,wireContracts} from './contracts.js'
import {esc} from './shared/html.js'
const money=n=>(n/100).toLocaleString('ar-EG')+' ج.م'
const hours=m=>Math.floor(m/60)+' س و'+m%60+' د'
const stats=items=>'<div class="payStats">'+items.map(([label,value])=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>').join('')+'</div>'
const form=(action,body,label)=>'<form data-pay="'+action+'">'+body+'<button class="primary">'+label+'</button></form>'
const amount=(key,label,value)=>'<label>'+label+'<input type="number" min="0" step="0.01" name="'+key+'" value="'+value+'" required></label>'
function teacherPanel(t){
 const disabled=t.rate===null
 const lessons=t.slots.map(x=>form('approve','<input type="hidden" name="slot" value="'+esc(x.id)+'"><span>'+esc(x.title)+' · '+esc(x.when.replace('T',' '))+' · '+x.duration+' د</span>','اعتماد التنفيذ')).join('')
 return '<details class="teacherPay" data-id="'+esc(t.id)+'"><summary>'+esc(t.name)+' · '+esc(t.subject)+'<small>متبقي '+money(t.left)+'</small></summary>'+
 stats([['الساعات',hours(t.minutes)],['المحصّل',money(t.income)],['مكافآت',money(t.bonus)],['خصومات',money(t.deduction)],['سلف',money(t.advance)],['الأجر المستحق',money(t.wages)],['المدفوع للمعلم',money(t.paid)],['المتبقي',money(t.left)],['المصروفات',money(t.cost)],['الصافي',money(t.net)]])+
 '<p><b>'+describe(t.plan)+'</b> · ثابت '+money(t.fixed)+' · عمولة '+money(t.share)+'</p>'+
 (t.locked?'<p>الاتفاق محفوظ. اختر شهرًا جديدًا من أعلى التقرير لتغييره.</p>':form('rate',fields(t.plan),'حفظ الأجر'))+
 '<small>يسري الاتفاق من الشهر المختار حتى تغييره. الراتب مرة واحدة للصفوف، والعمولة على المحصّل الموزّع للمعلم قبل المصروفات.</small>'+
 (disabled?'<p>احفظ الأجر أولًا لاعتماد الساعات.</p>':'<h3>الحصص المجدولة</h3>'+(lessons||'<small>لا توجد حصص سابقة بانتظار الاعتماد.</small>')+
 '<details><summary>إضافة حصة خارج الجدول</summary>'+form('approve','<label>الموضوع<input required name="title" maxlength="120"></label><label>بداية الحصة بتوقيت القاهرة<input type="datetime-local" required name="when"></label><label>المدة بالدقائق<input name="minutes" type="number" min="1" max="720" value="60" required></label>','اعتماد الحصة')+'</details>')+
 (t.left?'<h3>تسجيل صرف للمعلم</h3><small>سجّل ما دفعته فعلًا. لا يتم تحويل أموال. لا تضف هذا الأجر للمصروفات مرة أخرى.</small>'+form('payout',amount('amount','المدفوع بالجنيه',t.left/100)+'<label>طريقة الدفع أو الإيصال<input required name="note" maxlength="120"></label>','تسجيل الصرف'):'')+
 '<details><summary>سجل الساعات والصرف</summary>'+t.work.map(w=>'<p>'+esc(w.when.replace('T',' '))+' · '+esc(w.title)+' · '+hours(w.minutes)+(w.mode==='lesson'?' · بالحصة '+money(w.wage):!w.mode||w.mode==='hour'?' × '+money(w.rate)+' = '+money(w.wage):' · ضمن الاتفاق الشهري')+'</p>').join('')+t.payments.map(x=>'<p>'+esc(x.at)+' · '+esc(x.note)+' · '+money(x.amount)+'</p>').join('')+'</details></details>'
}
export async function payrollPanel(month,call,modal){
 const request=(action,values={})=>call({...values,op:'payroll',month,action})
 const data=await request('report')
 if(!data.rows)throw Error('تعذّر تحميل التقرير')
 modal('حسابات معلمي الصفوف','<section class="payPanel"></section>')
 const root=document.querySelector('.payPanel')
 let busy=false
 function draw(d,teacher){
  const pool=d.pool.map(x=>'<label class="payLine"><input type="checkbox" name="ids" value="'+esc(x.id)+'">'+esc(x.label)+' · '+(x.cost?'مصروف ':'تحصيل ')+money(x.cost||x.income)+' · '+esc(d.rows.find(t=>t.id===x.teacher)?.name||'غير موزّع')+'</label>').join('')
  root.innerHTML='<label>شهر الاستحقاق<input type="month" name="period" value="'+esc(month)+'"></label>'+
  stats([['المحصّل',money(d.income)],['الأجور',money(d.wages)],['مصروفات أخرى',money(d.cost)],['صافي المحصّل',money(d.net)]])+
  '<small>الصافي = المحصّل عن الشهر − أجور الحصص المعتمدة − المصروفات. تُنسب المجموعات لمعلمها تلقائيًا. الأرقام أولية حتى اعتماد كل الساعات وتوزيع المبالغ العامة.</small>'+
  (pool?'<details><summary>توزيع المبالغ العامة · '+d.unassigned+' غير موزّع</summary>'+form('allocate',pool+'<label>انقل المحدد إلى<select name="teacher"><option value="">غير موزّع</option>'+d.rows.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join('')+'</select></label>','حفظ التوزيع')+'</details>':'')+
  d.rows.map(teacherPanel).join('')+'<p role="status"></p>'
  if(d.closed){root.insertAdjacentHTML('afterbegin','<p>الشهر مقفل من المركز المالي</p>');root.querySelectorAll('form').forEach(f=>f.remove())}
  wireContracts(root)
  const opened=[...root.querySelectorAll('[data-id]')].find(x=>x.dataset.id===teacher)
  if(opened)opened.open=true
  root.onsubmit=async e=>{
   e.stopPropagation();e.preventDefault()
   if(busy)return
   const f=e.target,action=f.dataset.pay,fd=new FormData(f),v=Object.fromEntries(fd)
   v.teacher=f.closest('[data-id]')?.dataset.id||v.teacher
   if(action==='allocate')v.ids=fd.getAll('ids')
   if(action==='approve'){const t=d.rows.find(t=>t.id===v.teacher);v.expected=t.rate;v.expectedMode=t.plan.mode}
   if(action==='payout'){
    if(!confirm('تأكيد تسجيل صرف '+v.amount+' جنيه للمعلم؟'))return
    v.ref=f.dataset.ref??=crypto.randomUUID()
   }
   busy=true
   try{
    const next=await request(action,v)
    if(!next.rows)throw Error('أعد تسجيل الدخول')
    draw(next,v.teacher)
    root.querySelector('[role=status]').textContent='تم الحفظ'
   }catch(err){f.querySelector('button').insertAdjacentHTML('afterend','<small role="alert">'+esc(err.message)+'</small>')}
   finally{busy=false}
  }
  root.querySelector('[name=period]').onchange=async e=>{
   if(!e.target.value||busy)return
   busy=true
   try{
    const value=e.target.value,next=await call({op:'payroll',action:'report',month:value})
    if(!next.rows)throw Error('تعذّر تحميل الشهر')
    month=value;draw(next)
   }catch(err){e.target.value=month;root.querySelector('[role=status]').textContent=err.message}
   finally{busy=false}
  }
 }
 draw(data)
}
export function historyPanel(history,date){
 const groups=[]
 for(const x of history){
  const prev=groups.at(-1)
  if(prev&&prev.action===x.action&&prev.device===x.device&&new Date(prev.at).toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'})===new Date(x.at).toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'}))prev.times.push(x.at)
  else groups.push({...x,times:[x.at]})
 }
 return '<details class="card auditLog"><summary>سجل حساب الأدمن <small>آخر '+history.length+' عملية</small></summary>'+
 '<button type="button" data-op="hideHistory">إخفاء السجل على هذا الجهاز</button>'+
 (groups.map(x=>'<details><summary><b>'+esc(x.action)+'</b> · '+esc(x.device)+'<small>'+date(x.at)+(x.times.length>1?' · × '+x.times.length:'')+'</small></summary>'+x.times.map(t=>'<small>'+date(t)+'</small>').join('')+'</details>').join('')||'<p>لا توجد عمليات.</p>')+'</details>'
}