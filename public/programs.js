import {describe,fields,wireContracts} from './contracts.js'
import {esc} from './shared/html.js'
import {prepareMaterial,downloadMaterial} from './features/study/uploads.js'
const money=n=>(n/100).toLocaleString('ar-EG',{maximumFractionDigits:2})+' ج.م'
const duration=n=>Math.floor(n/60)+' س · '+n%60+' د'
const button=(title,action,id='')=>'<button type="button" data-work="'+action+'" data-key="'+esc(id)+'">'+title+'</button>'
const field=(title,name,type='text',value='',extra='required')=>'<label>'+title+'<input type="'+type+'" name="'+name+'" value="'+esc(value)+'" '+extra+'></label>'
const cash=(title,name,n=0)=>field(title,name,'number',n/100,'required min="0" step="0.01"')
const area=(label,k,v='',opt='')=>'<label>'+label+'<textarea name="'+k+'" rows="3" '+opt+'>'+esc(v)+'</textarea></label>'
const pick=(title,k,items,value)=>'<label>'+title+'<select required name="'+k+'">'+items.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===value?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label>'
const check=(k,x,yes)=>'<label class="tick"><input type="checkbox" name="'+k+'" value="'+esc(x.id)+'" '+(yes?'checked':'')+'> '+esc(x.name)+'</label>'
const card=(title,content)=>'<article class="card"><h2>'+title+'</h2>'+content+'</article>'
const roles={teacher:'معلم',helper:'مساعد',student:'طالب'}
const types={lesson:'درس',task:'واجب',exam:'امتحان'}
const options=obj=>Object.entries(obj).map(([id,name])=>({id,name}))
const row=(l,r='')=>'<div class="row"><div>'+l+'</div><div class="actions">'+r+'</div></div>'
const summary=f=>'<div class="programStats">'+[['الساعات المعتمدة',duration(f.minutes)],['المستحق على الطلاب',money(f.due)],['المحصّل',money(f.paid)],['الرصيد المتبقي',money(f.due-f.paid)],['أجر المعلم المستحق',money(f.wages)],['صُرف للمعلم',money(f.disbursed)],['المتبقي للمعلم',money(f.remaining)],['مصروفات أخرى',money(f.cost)],['صافي المحصّل',money(f.net)]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'
function reports(courses){
 const groups=new Map()
 for(const c of courses){
  if(!groups.has(c.teacher))groups.set(c.teacher,{name:c.teacherName,subjects:new Set(),n:0})
  const r=groups.get(c.teacher)
  r.subjects.add(c.subject);r.n++
  for(const k of ['due','paid','cost','net','minutes','wages','disbursed','remaining'])r[k]=(r[k]||0)+c.finance[k]
 }
 return card('حساب كل معلم','<p>الدورات الخاصة فقط، بما فيها المؤرشفة. الصافي = المحصّل − أجور الحصص المعتمدة − المصروفات الأخرى. الرصيد السالب دفعة مقدّمة.</p>'+([...groups.values()].map(r=>'<h3>'+esc(r.name)+' · '+esc([...r.subjects].join('، '))+' · '+r.n+' دورات</h3>'+summary(r)).join('')||'لا توجد دورات بعد.'))
}
export function mountPrograms(app,{call,notify,modal,independent,selected,select}){
 app.innerHTML='<main class="programs"><header><h1>التدريبات والحصص الخاصة</h1><div class="actions">'+(!independent?'<button data-op="schoolBack">→ الصفحة السابقة</button><button data-op="schoolHome">الرئيسية</button>':'')+'<button data-op="logout">خروج</button></div></header><div id="workspace">جارٍ التحميل…</div></main>'
 const root=app.querySelector('#workspace')
 let data,c,tab='sessions',busy=false
 const request=(action,values={})=>call({...values,op:'program',action,course:c?.id})
 const staff=role=>data.people.filter(p=>p.role===role&&!p.disabled)
 const studentName=k=>esc(c.members.find(x=>x.id===k)?.name)
 function draw(result){
  if(!root.isConnected)return
  if(result.login){location.reload();return}
  data=result
  selected=result.selected||selected
  c=data.courses.find(x=>x.id===selected)
  select(c?.id||'home')
  const admin=data.admin
  if(!c){
   root.innerHTML=(admin?'<section class="trainingStart"><div><h2>إدارة التدريبات</h2><p>أنشئ دورة أو دبلومة أو مجموعة أو حصة فردية.</p></div>'+button('＋ إضافة تدريب جديد','create')+'</section><div class="actions">'+button('＋ معلم مستقل','teacher')+button('＋ مساعد مستقل','helper')+button('حسابات الدورات','people')+button('تقارير المعلمين','reports')+'</div><p>اختر معلمًا موجودًا أو أنشئ معلمًا مستقلًا لا يدخل صفوف المدرسة.</p>':'')+
    '<div class="courseGrid">'+data.courses.map(x=>card(esc(x.title),'<b>'+esc(x.subject)+' · '+esc(x.kind)+'</b><p>'+esc(x.teacherName)+'</p><small>'+esc(x.start)+' ← '+esc(x.end)+'</small>'+row(x.archived?'مؤرشفة':'',button('فتح','open',x.id)))).join('')+'</div>'+(!data.courses.length?card('لا توجد دورات حاليًا',admin?'اضغط على «إضافة تدريب جديد» ثم اختر المادة والمعلم.':'تظهر هنا الدورات التي خصصتها الإدارة لك.'):'')
   return
  }
  const teach=admin||c.role==='teacher',student=c.role==='student',active=!c.archived
  const tabs={sessions:'الحصص والحضور',materials:'الدروس والتكليفات',...(!student?{members:'الطلاب'}:{}),...(admin?{finance:'الحسابات'}:{})}
  if(!tabs[tab])tab='sessions'
  let body=''
  if(tab==='members'){
   if(admin&&active)body+=button('＋ تسجيل طالب','student')+button('ربط طالب مسجّل','enroll')
   body+=c.members.map(p=>row(esc(p.name),admin?(data.people.find(x=>x.id===p.id)?.username?'له حساب':'داخلي فقط'):'')).join('')
  }
  if(tab==='sessions'){
   if(teach&&active)body+=button('＋ حصة جديدة','session')
   body+=c.sessions.map(s=>row('<b>'+esc(s.topic)+'</b><br><small>'+esc(s.when.replace('T',' · '))+' · '+s.minutes+' دقيقة</small>',(s.done?(student?(s.present.length?'حاضر':'غائب'):'منفّذة · '+s.present.length+' حاضر'):'مجدولة')+(!student?button(s.done?'كشف الحضور':'الحضور','attendance',s.id):''))).join('')||'<p>لا توجد حصص مجدولة.</p>'
  }
  if(tab==='materials'){
   if(teach&&active)body+=Object.entries(types).map(([k,v])=>button('＋ '+v,k)).join('')
   body+=c.materials.map(m=>row('<small>'+types[m.kind]+'</small><br><b>'+esc(m.title)+'</b>',button('فتح','item',m.id))).join('')||'<p>لا توجد مواد منشورة.</p>'
  }
  if(tab==='finance'){
   body+=summary(c.finance)+'<p>'+money(c.price)+(c.mode==='session'?' للحصة التي حضرها الطالب':' للاشتراك كاملًا')+' · '+describe(c.agreement)+'</p>'
   if(active)body+=button('نظام أجر المعلم','agreement')
   body+='<details><summary>تفاصيل الأجر حسب الشهر</summary>'+c.finance.months.map(x=>row(esc(x.month)+' · '+duration(x.minutes),'حصص '+money(x.work)+' · ثابت '+money(x.fixed)+' · نسبة '+money(x.share)+' · الإجمالي '+money(x.wages))).join('')+'</details>'
   if(active)body+=button('تحصيل دفعة','payment')+button('مصروف آخر','expense')
   if(active&&c.finance.remaining>0)body+=button('تسجيل صرف للمعلم','payout')
   body+=c.finance.balances.map(x=>row(studentName(x.id),'دفع '+money(x.paid)+' · المتبقي '+money(x.due-x.paid))).join('')+'<h3>سجل الحركات</h3>'+c.ledger.map(l=>row(esc(l.at)+' · '+(l.payout?'صرف للمعلم':l.student?studentName(l.student):'مصروف')+' · '+esc(l.note),money(l.amount))).join('')
  }
  root.innerHTML='<div class="actions">'+button('كل الدورات','open')+(admin?(!active?'':button('تعديل','edit'))+button(active?'أرشفة':'استعادة','archive'):'')+button('تحديث','reload')+'</div>'+
   card(esc(c.title)+(active?'':' · مؤرشفة'),'<b>'+esc(c.subject)+' · '+esc(c.teacherName)+'</b><p>'+esc(c.description)+'</p><small>'+esc(c.start)+' ← '+esc(c.end)+'</small>'+(admin?'<p>'+esc(c.notes)+'</p>':'')+(student?'<p>المدفوع '+money(c.balance.paid)+' · المتبقي '+money(c.balance.due-c.balance.paid)+'</p>':''))+
   '<div class="actions">'+Object.entries(tabs).map(([k,t])=>button(t,'tab',k).replace('<button','<button aria-pressed="'+(tab===k)+'"')).join('')+'</div>'+card(tabs[tab],body)
 }
 function form(title,action,body,extra={}){
  modal(title,'<form class="programForm">'+body+'<p id="partStatus" role="status"></p><button class="primary">حفظ</button></form>')
  const f=document.querySelector('.programForm')
  f.onsubmit=async e=>{
   e.preventDefault();e.stopPropagation()
   const fd=new FormData(f),v={...Object.fromEntries(fd),...extra}
   for(const k of ['present','helpers','answers'])v[k]=fd.getAll(k)
   if(action==='material'&&!v.material?.size)delete v.material
   await save(action,v,f)
  }
  return f
 }
 async function save(action,v={},f){
  if(busy)return
  busy=true
  if(f)f.querySelector('.primary').disabled=true
  try{
   if(v.material)await prepareMaterial(v,b=>request('part',b))
   const result=await request(action,v)
   if(!root.isConnected)return
   document.querySelector('dialog').close()
   draw(result)
   if(result.code)modal('حساب الدورات والحصص الخاصة','<p>اختر «الدورات والحصص الخاصة» عند الدخول. انسخ البيانات الآن.</p><b>'+esc(result.code.username)+'</b><input readonly dir="ltr" value="'+esc(result.code.password)+'">')
   else notify('تم الحفظ')
  }catch(e){if(f?.isConnected)f.querySelector('#partStatus').textContent=e.message;else notify(e.message)}
  finally{busy=false;if(f)f.querySelector('.primary').disabled=false}
 }
 function courseForm(action){
  if(!staff('teacher').length){notify('أضف المعلم أولًا ثم أنشئ التدريب');return root.querySelector('[data-work=teacher]').click()}
  const x=c||{}
  form(action==='create'?'إضافة تدريب جديد':'تعديل التدريب',action,field('اسم التدريب أو المجموعة','title','text',x.title)+field('المادة','subject','text',x.subject)+
   field('النوع','kind','text',x.kind||'مجموعة','required list="kinds"')+'<datalist id="kinds"><option>دبلومة</option><option>مجموعة</option><option>فردي</option><option>سنة دراسية</option><option>دورة تدريبية</option></datalist>'+
   pick('المعلم','teacher',staff('teacher'),x.teacher)+'<b>المساعدون</b>'+staff('helper').map(p=>check('helpers',p,x.helpers?.includes(p.id))).join('')+
   field('من','start','date',x.start)+field('إلى','end','date',x.end)+pick('نظام السداد','mode',options({session:'عن كل حصة حضور',package:'اشتراك كامل'}),x.mode)+
   cash('السعر للطالب بالجنيه','price',x.price)+cash('أجر الساعة الافتراضي قبل تحديد الاتفاق','rate',x.rate)+'<small>بعد الحفظ اختر الحسابات ← نظام أجر المعلم لتعيين الراتب أو النسبة أو أجر الحصة.</small>'+area('وصف للطلاب','description',x.description)+area('ملاحظات الإدارة فقط','notes',x.notes))
 }
 function showItem(m){
  const body='<p style="white-space:pre-wrap">'+esc(m.body)+'</p>'+(m.url?'<a href="'+esc(m.url)+'" target="_blank" rel="noopener noreferrer">فتح الرابط</a>':'')+(m.file?'<button type="button" id="grab">تنزيل الملف</button>':'')
  if(c.role==='student'&&m.kind!=='lesson'&&!m.answers.length&&!c.archived){
   form(m.title,'answer',body+(m.questions?m.questions.map(q=>pick(esc(q[0]),'answers',[{id:'',name:'اختر الإجابة'},...q.slice(1).map((name,i)=>({id:i+1,name}))])).join(''):area('إجابة الواجب','body','','required'))+'<small>تسليم واحد فقط</small>',{item:m.id})
  }else{
   modal(m.title,body+m.answers.map(a=>row(studentName(a.student)+' · '+esc(a.at)+'<p>'+esc(a.body)+'</p>'+(a.choices?'<ol>'+a.choices.map((v,i)=>'<li>'+esc(m.questions[i][0])+' · '+esc(m.questions[i][Number(v)])+'</li>').join('')+'</ol>':''),(a.score===undefined?'بانتظار التصحيح':a.score+' / '+a.max)+(c.role!=='student'&&!c.archived&&m.kind==='task'?button('تصحيح','grade',a.student):''))).join(''))
   for(const el of document.querySelectorAll('dialog [data-work=grade]'))el.onclick=()=>form('تصحيح','grade',field('الدرجة من ١٠٠','score','number','','required min=0 max=100'),{item:m.id,student:el.dataset.key})
  }
  const grab=document.querySelector('#grab')
  if(grab)grab.onclick=()=>downloadMaterial(m,b=>request('file',b),notify).catch(e=>notify(e.message))
 }
 root.onclick=async e=>{
  const el=e.target.closest('[data-work]')
  if(!el||busy)return
  const {work:k,key:id}=el.dataset
  if(k==='open'){selected=id;tab='sessions';draw(data)}
  if(k==='tab'){tab=id;draw(data)}
  if(k==='reload')load()
  if(k==='reports')modal('تقارير الدورات الخاصة',reports(data.courses))
  if(k==='create'||k==='edit')courseForm(k)
  if(k==='archive'&&confirm(c.archived?'استعادة الدورة؟':'أرشفة الدورة وإيقاف التعديل والتسليم؟'))save(k,{archived:!c.archived})
  if(roles[k]){
   const learner=k==='student'
   const f=form('تسجيل '+roles[k],'person',field('الاسم','name')+(learner?check('online',{id:1,name:'إنشاء حساب دخول مستقل'},false):'')+field('اسم المستخدم','username','text','','required maxlength="48"'),{role:k})
   if(learner){
    const toggle=()=>{f.elements.username.disabled=!f.elements.online.checked;f.elements.username.parentElement.hidden=f.elements.username.disabled}
    f.elements.online.onchange=toggle;toggle()
   }
  }
  if(k==='people'){
   modal('حسابات الدورات',data.people.filter(p=>p.id.startsWith('D:')).map(p=>row(esc(p.name)+' · '+roles[p.role]+'<br>'+esc(p.username||'داخلي فقط'),button(p.disabled?'تفعيل':p.username?'تغيير كلمة المرور':'إصدار حساب','reset',p.id)+(p.username&&!p.disabled?button('إيقاف','disable',p.id):''))).join('')||'لا توجد حسابات مستقلة.')
   for(const b of document.querySelectorAll('dialog [data-work]'))b.onclick=()=>{
    const p=data.people.find(x=>x.id===b.dataset.key)
    if(b.dataset.work==='disable'){if(confirm('إيقاف الدخول لهذا الحساب؟'))save('disable',{person:p.id});return}
    form('إصدار كلمة مرور جديدة','reset',field('اسم المستخدم','username','text',p.username),{person:p.id})
   }
  }
  if(k==='enroll')form('ربط طالب','enroll',pick('الطالب','student',staff('student').filter(x=>!c.members.includes(x.id))))
  if(k==='session')form('موعد حصة','session',field('الموضوع','topic')+field('بتوقيت القاهرة','when','datetime-local')+field('المدة بالدقائق','minutes','number',60))
  if(k==='attendance'){
   const s=c.sessions.find(x=>x.id===id)
   if(s.done||c.archived)return modal(s.topic,c.members.filter(p=>!s.roster||s.roster.includes(p.id)).map(p=>row(esc(p.name),s.present.includes(p.id)?'حاضر':'غائب')).join('')||'لا يوجد طلاب')
   form('كشف الحضور','attendance',c.members.map(p=>check('present',p,s.present.includes(p.id))).join('')+(c.role==='helper'?'':check('complete',{id:1,name:'اعتماد تنفيذ الحصة نهائيًا واحتساب الأجر'},false)),{session:id})
  }
  if(k==='agreement'){
   const f=form('نظام أجر '+c.teacherName,'agreement','<p>يشمل كل تدريبات هذا المعلم فقط. الراتب يُحتسب مرة واحدة في أقدم تدريب ساري، والنسبة على تحصيل كل تدريب.</p>'+fields(c.agreement,c.now)+'<small>بعد اعتماد الحصص أو تسجيل صرف، اختر الشهر التالي. الاتفاقات المحفوظة</small>'+Object.entries(c.history).sort().map(([m,p])=>row(esc(m),describe(p))).join(''))
   wireContracts(f)
  }
  if(k==='payout')form('تسجيل صرف للمعلم','payout','<p>'+esc(c.teacherName)+' · المتبقي '+money(c.finance.remaining)+'</p><small>سجّل المبلغ المدفوع فعليًا فقط. لا يتم تحويل أموال أو خصم الأجر مرة أخرى من الصافي.</small>'+cash('المبلغ بالجنيه','amount',c.finance.remaining)+field('طريقة الدفع أو رقم الإيصال','note'),{ref:crypto.randomUUID()})
  if(k==='payment'||k==='expense')form(k==='payment'?'دفعة طالب':'مصروف بخلاف أجر المعلم','entry',(k==='payment'?pick('الطالب','student',c.members):'')+cash('المبلغ','amount')+field('البيان','note'))
  if(types[k])form(types[k],'material',field('العنوان','title')+area('الشرح أو التعليمات','body','','required')+field('رابط اختياري','url','url','','pattern="https://.+"')+field('ملف اختياري حتى ٣٠ ميجابايت','material','file','','accept=".pdf,.docx,.pptx,.xlsx,.jpg,.jpeg,.png"')+(k==='exam'?area('كل سؤال في سطر، ثم ٤ اختيارات ورقم الإجابة','questions','','required placeholder="٢ + ٢ | ٣ | ٤ | ٥ | ٦ | 2"'):'') ,{kind:k})
  if(k==='item')showItem(c.materials.find(x=>x.id===id))
 }
 async function load(){
  try{draw(await request('list'))}catch(e){if(root.isConnected)root.innerHTML=esc(e.message)+button('إعادة المحاولة','reload')}
 }
 load()
}