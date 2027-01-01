import {planner,bindPlanner} from './features/experience/planner.js'
import {grades} from './core.js'
import {esc} from './shared/html.js'
const cash=x=>((x||0)/100).toLocaleString('ar-EG')+' ج.م'
const stamp=x=>new Date(x).toLocaleString('ar-EG',{timeZone:'Africa/Cairo'})
const input=(k,label)=>'<label>'+label+'<input name="'+k+'" required maxlength="120" autocomplete="off"></label>'
const btn=(k,label)=>'<button type="button" data-fin="'+k+'">'+label+'</button>'
const stat=(title,value)=>'<div><small>'+title+'</small><strong>'+cash(value)+'</strong></div>'
const form=(key,body,title)=>'<form data-ledger="'+key+'">'+body+'<button class="primary">'+title+'</button><p role="alert"></p></form>'
export function businessAnswer(d,question){
 const q=question.trim().replace(/[أإآ]/g,'ا')
 if(/تجديد|جدد|استمرار|تسرب|انسحاب/.test(q)&&d.retention)return renewalText(d.retention)
 if(/مدرس|معلم/.test(q)){
  const totals=new Map()
  for(const x of d.rows){
   const key=x.unit==='صفوف'?'F:'+x.id:x.teacherId
   if(!key)return 'هذا الإقفال قديم ولا يحتوي على معرّفات كل المعلمين. راجع التفصيل حسب النشاط.'
   const row=totals.get(key)||{name:x.name,net:0}
   row.net+=x.net
   totals.set(key,row)
  }
  const top=[...totals.values()].sort((a,b)=>b.net-a.net)[0]
  return top?'أعلى صافي مسجل · '+top.name+' · '+cash(top.net)+(d.unassigned?' · توجد مبالغ لم توزّع بعد.':''):'لا توجد بيانات للمعلمين.'
 }
 if(/مجموعة|مجموعات/.test(q))return d.weekly.groups.length?'راجع فتح مجموعة إضافية عند ٤٥ طالبًا فأكثر · '+d.weekly.groups.join('، '):'لا توجد مجموعة بلغت ٤٥ طالبًا.'
 if(/تكلف|مصروف|مصاريف/.test(q))return 'مصروفات وأجور · '+cash(d.cost+d.wages)
 if(/تحصيل|ايراد/.test(q))return 'التحصيل · '+cash(d.income)
 if(/ربح|ارباح|صافي/.test(q))return 'الصافي · '+cash(d.net)
 return 'اسأل عن أعلى معلم ربحًا، المجموعات، التحصيل، المصاريف أو صافي الربح.'
}
function renewalText({renewals:r,exits}){
 return 'من '+r.base+' طالب دفعوا في '+r.previous+'، دفع '+r.renewed+' في الشهر المعروض. الانسحابات المسجّلة '+exits.length+'. تأخّر الدفع وحده لا يعني الانسحاب.'
}
function assistant(d){
 const tips=['آخر ٧ أيام · '+d.weekly.actions+' حركة مسجلة في السجل المالي. إجمالي الطلبات والمهام المعلقة الآن · '+d.weekly.waiting+'.']
 if(d.retention?.renewals)tips.push(renewalText(d.retention))
 if(d.weekly.groups.length)tips.push(businessAnswer(d,'مجموعات'))
 for(const x of d.alerts)tips.push('راجع '+x.action+' بقيمة '+cash(x.amount)+'، تتجاوز ثلاثة أمثال وسيط نفس النوع هذا الشهر.')
 for(const [i,x] of d.future.entries())tips.push(x.month+' · تحصيل تقديري '+cash(x.value)+' · مصروفات وأجور تقديرية '+cash(d.costs[i].value)+(i?' · مبني على التقدير السابق.':'.'))
 if(d.unassigned)tips.push('وزّع الحركات العامة من حسابات المعلمين قبل مراجعة العمولات.')
 const open=d.rows.filter(t=>t.left>0).sort((a,b)=>b.left-a.left)
 if(open.length)tips.push('أكبر رصيد مستحق للمعلم '+open[0].name+' · '+cash(open[0].left)+' في '+open[0].subject+'.')
 const deficit=d.rows.filter(t=>t.net<0)
 if(deficit.length)tips.push('راجع التحصيل في '+deficit.length+' حسابات تتجاوز فيها الأجور والمصروفات الإيراد المسجّل.')
 if(d.risks.length)tips.push('راجع مؤشرات '+d.risks.length+' من الطلاب قبل التواصل معهم.')
 const ai=d.prediction
 if(ai.estimate!=null)tips.push('التقدير لشهر '+ai.month+' هو '+cash(ai.estimate)+'.')
 if(d.evaluation?.review)tips.push('تقدير آخر شهر كان أدق في المتوسط. راجع تغيّر التحصيل قبل الاعتماد على التوقع.')
 if(!tips.length)tips.push('لا توجد تنبيهات من الأرقام المتاحة حاليًا. راجع الحصص المنفّذة قبل الإقفال.')
 return '<section class="noPaper insightBox"><h3>مساعد بيان</h3><label>اسأل عن الشهر المعروض<input maxlength="120" data-ask placeholder="مين أكتر مدرس بيحقق أرباح؟"></label><p data-answer aria-live="polite"></p><ul>'+tips.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></section>'
}
function retentionPanel({students,options,exits}){
 const counts=options.map(reason=>({reason,n:exits.filter(x=>x.reason===reason).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n)
 return '<details><summary>أسباب الانسحاب المسجلة · '+exits.length+'</summary><p>حسب الشهر المعروض. تحديث إحصائي فقط، يظل الحساب والرصيد كما هما.</p>'+
 counts.map(x=>'<p>'+esc(x.reason)+' · '+x.n+'</p>').join('')+
 form('withdrawal','<label>الطالب<select name="student" required><option value="">اختر الطالب</option>'+students.map(x=>'<option value="'+esc(x.id)+'">'+esc([x.name,grades[x.g],exits.find(r=>r.student===x.id)?.reason].filter(Boolean).join(' · '))+'</option>').join('')+'</select></label><label>السبب<select name="reason">'+options.map(x=>'<option>'+esc(x)+'</option>').join('')+'<option value="">إلغاء تسجيل الانسحاب</option></select></label>','حفظ حالة المتابعة')+'</details>'
}
function dashboard(d){
 const ai=d.prediction
 const ev=d.evaluation
 const accuracy=ev?.count?'اختبار رجعي على '+ev.count+' من الأشهر المقفلة. متوسط الخطأ المطلق للتوقع '+cash(ev.error)+'، وباستخدام آخر شهر فقط '+cash(ev.baseline)+'. الأقل أدق.'+(ev.count<3?' العينة صغيرة للحكم.':''):'يلزم ٧ أشهر متتالية مقفلة على الأقل لاختبار التوقع على شهر لم يدخل في اختياره.'
 const forecast=ai.estimate===undefined?'يلزم إقفال ٦ شهور متتالية قبل الشهر الحالي. المتاح '+ai.samples+' من ٦.':'المتوقع '+cash(ai.estimate)+' · متوسط الخطأ أثناء اختيار النموذج '+cash(ai.error)+' · '+ai.method+' · '+ai.samples+' أشهر'
 const rows=d.rows.map(x=>'<article><h3>'+esc(x.name)+' · '+x.unit+' · '+esc(x.subject)+'</h3><small>'+Math.floor(x.minutes/60)+' س و'+x.minutes%60+' د · مكافآت '+cash(x.bonus)+' · خصومات '+cash(x.deduction)+' · سلف '+cash(x.advance)+'</small><div class="payStats">'+stat('المحصّل',x.income)+stat('المصروفات',x.cost)+stat('مستحق',x.wages)+stat('المدفوع',x.paid)+stat('المتبقي',x.left)+stat('الصافي',x.net)+'</div></article>').join('')
 const options=d.rows.map((x,i)=>'<option value="'+i+'">'+esc(x.name)+' · '+x.unit+' · '+esc(x.subject)+'</option>').join('')
 const days=(k,title)=>'<label>'+title+'<input name="'+k+'" type="number" required min="1" max="28" value="'+d.settings[k]+'"></label>'
 return '<div class="actions noPaper"><label>الشهر<input type="month" name="financialMonth" value="'+d.month+'"></label>'+btn('excel','تنزيل Excel')+btn('pdf','طباعة / حفظ PDF')+'</div>'+
 '<div class="finTop"><strong>'+d.month+' · '+(d.closed?'مقفل منذ '+stamp(d.closed):'مفتوح')+'</strong><h2>صافي المحصّل · '+cash(d.net)+'</h2><small>الصفوف حسب شهر الاستحقاق، والتدريبات حسب تاريخ التحصيل. الصافي بعد الأجور والمصروفات.</small></div>'+
 '<div class="payStats">'+stat('المحصّل',d.income)+stat('المصروفات',d.cost)+stat('الأجور',d.wages)+stat('المدفوع شامل السلف',d.paid)+stat('المتبقي',d.left)+'</div>'+
 (d.unassigned?'<p>حركات غير موزّعة ضمن الإجمالي فقط · '+d.unassigned+'، راجع حسابات المعلمين قبل الإقفال.</p>':'')+
 planner()+assistant(d)+'<div class="noPaper">'+retentionPanel(d.retention)+
 (!d.closed&&options?'<details><summary>مكافأة أو خصم أو سلفة</summary>'+form('adjust','<label>المعلم والحساب<select name="line">'+options+'</select></label><label>النوع<select name="kind"><option value="bonus">مكافأة</option><option value="deduction">خصم</option><option value="advance">سلفة من المستحق</option></select></label><label>المبلغ بالجنيه<input name="amount" type="number" min="0.01" step="0.01" required></label>'+input('note','سبب الحركة')+'<small>السلفة تُسجّل كدفعة من المستحق ولا تخصم من الربح مجددًا. لا يتم تحويل أموال.</small>','تسجيل الحركة')+'</details>':'')+
 '<details><summary>'+(d.closed?'إعادة فتح الشهر':'إقفال الشهر')+'</summary><p>الإقفال يمنع تسجيل الحركات المالية في الشهر المحدد. راجع الأرصدة والدفعات قبل التأكيد.</p>'+form(d.closed?'reopen':'close',input('note','السبب'),d.closed?'تأكيد إعادة الفتح':'تأكيد الإقفال')+'</details>'+
 '<details><summary>سجل التعديلات المالية · '+d.log.length+'</summary>'+d.log.map(l=>'<p><b>'+esc(l.action)+' · '+esc(l.subject)+'</b> '+(l.amount==null?'':cash(l.amount))+'<br>'+esc(l.note)+'<br><small>'+esc(l.actor)+' · '+stamp(l.at)+'</small></p>').join('')+'</details>'+
 '<details><summary>تنبيهات الأدمن الشهرية</summary><small>تظهر في الجرس عند فتح المنصة أو تحديث الإشعارات من يوم الاستحقاق. اختر من ١ إلى ٢٨.</small>'+form('schedule',days('collection','يوم التحصيل')+days('salary','يوم صرف الأجور'),'حفظ المواعيد')+'</details>'+
 '<details><summary>توقع التحصيل · '+ai.month+'</summary><p>'+forecast+'</p>'+(ev?.count>=3&&Number.isFinite(ai.estimate)?'<p>اختبار التخطيط لو تكرر متوسط الخطأ السابق · من '+cash(Math.max(0,ai.estimate-ev.error))+' إلى '+cash(ai.estimate+ev.error)+'. ده سيناريو تقريبي ومش ضمان للتحصيل.</p>':'')+'<p data-evaluation>'+accuracy+'</p><small>تقدير فقط. نختار الأقل خطأ بين نموذج الاتجاه وآخر تحصيل فعلي. '+ai.version+'</small></details>'+
 (d.check?.estimate!=null?'<p>اختبار تقدير الشهر المقفل · التقدير '+cash(d.check.estimate)+' · الفارق الفعلي '+cash(Math.abs(d.income-d.check.estimate))+' · '+esc(d.check.version)+'</p>':'')+
  '<details><summary>طلاب يحتاجون متابعة الآن · '+d.risks.length+'</summary><small>مؤشرات للمراجعة فقط مبنية على الغياب والواجبات والدرجات.</small>'+d.risks.map(s=>'<p><b>'+esc(s.name)+'</b> · '+esc(s.reasons.join('، '))+'</p>').join('')+'</details></div>'+
 '<h2>كشف مستحقات المعلمين</h2>'+rows
}
export async function financePanel(month,call,modal){
 const request=(action,values={})=>call({op:'finance',month,action,...values})
 let data=await request('dashboard')
 if(!data.rows)throw Error('سجّل الدخول مرة أخرى')
 modal('المركز المالي','<section class="payPanel financePanel"></section>')
 const root=document.querySelector('.financePanel')
 let busy=false
 const draw=d=>{data=d;root.innerHTML=dashboard(d);bindPlanner(root)}
 draw(data)
 root.oninput=e=>{if(e.target.matches('[data-ask]'))root.querySelector('[data-answer]').textContent=businessAnswer(data,e.target.value)}
 root.onclick=async e=>{
  const k=e.target.dataset.fin
  if(k==='pdf')window.print()
  if(k==='excel')try{(await import('./export.js')).download(data)}catch{alert('تعذّر إنشاء الملف')}
 }
 root.onchange=async e=>{
  if(e.target.name!=='financialMonth')return
  if(busy||!e.target.value){e.target.value=month;return}
  busy=true
  try{
   const d=await request('dashboard',{month:e.target.value})
   if(!d.rows)throw Error()
   month=d.month;draw(d)
  }catch{e.target.value=month;alert('تعذّر تحميل الشهر')}finally{busy=false}
 }
 root.onsubmit=async e=>{
  e.stopPropagation();e.preventDefault()
  if(busy)return
  const f=e.target,k=f.dataset.ledger,v=Object.fromEntries(new FormData(f))
  if(k==='adjust'){
   const x=data.rows[+v.line]
   v.unit=x.unit;v.id=x.id;v.ref=f.dataset.ref??=crypto.randomUUID()
  }
  if(k!=='schedule'&&!confirm('تأكيد '+f.querySelector('button').textContent+' لشهر '+month+'؟'))return
  busy=true
  try{
   const d=await request(k,v)
   if(!d.rows)throw Error('سجّل الدخول مرة أخرى')
   draw(d)
   root.insertAdjacentHTML('afterbegin','<p class="noPaper" role="status">تم الحفظ</p>')
  }catch(err){f.querySelector('[role=alert]').textContent=err.message}finally{busy=false}
 }
}
