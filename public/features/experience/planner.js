import {robustCapacity,compareCapacity,pilotValue,sensitivity,priorities} from './capacity.js'

const units=new Intl.NumberFormat('ar-EG',{maximumFractionDigits:2})
const money=n=>units.format(n/100)+' ج.م'
const percent=n=>units.format(n*100)+'٪'
const field=(name,title,value,min=0,max=1000000,step='0.01')=>
 '<label>'+title+'<input type="number" required min="'+min+'" max="'+max+'" step="'+step+'" data-model="'+name+'" value="'+value+'"></label>'
const whole=(k,t,v,min,max)=>field(k,t,v,min,max,'1')
const scenarios=['منخفض','متوسط','مرتفع']

function compareLabel(first,second){
 return '<label>'+first+' أم '+second+'؟<select data-priority>'+
 [[1,'متساويان'],[3,first+' ×٣'],[5,first+' ×٥'],[1/3,second+' ×٣'],[1/5,second+' ×٥']].map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>'
}
function preferenceText(rows,ratios,name){
 const {weights,inconsistency,choice}=priorities(rows,ratios)
 const detail=choice?'الاختيار المتوازن · '+name(choice.groups):'المقارنات متعارضة. راجع الأولويات قبل الاعتماد على الترتيب.'
 return '<h3>'+detail+'</h3><p>نسبة عدم الاتساق '+percent(inconsistency)+' · نوقف الترجيح فوق ١٠٪.</p>'+
 (choice?'<small>الأوزان · الصافي '+percent(weights[0])+' · الحماية '+percent(weights[1])+' · الاستيعاب '+percent(weights[2])+'. نقارن كل معيار بين أدنى وأعلى قيمة في البدائل المقبولة غير المتفوَّق عليها.</small>':'')
}
export function planner(){
 return '<details class="decision noPaper"><summary>قبل فتح مجموعة جديدة · محاكاة شهر واحد</summary>'+
 '<p>الأرقام الأولى مثال قابل للتغيير، وليست توقعات من بيانات الطلاب. افترض مجموعات متساوية وتحصيل الرسوم كاملة ممن ينضمّون. لا يتغيّر أي سجل.</p>'+
 '<div class="modelFields">'+field('price','رسوم الطالب بالجنيه',250)+field('variable','تكلفة كل طالب',50)+field('fixed','تكلفة المجموعة مع الأجر',3000)+
 whole('capacity','سعة المجموعة',25,1,50)+whole('limit','أقصى عدد مجموعات',3,1,3)+field('loss','أقصى خسارة مقبولة إجمالًا',2000)+'</div>'+
 '<h3>الطلب الإضافي بعد ملء الأماكن المتاحة</h3>'+
 scenarios.map((s,i)=>'<div class="modelRow"><b>'+s+'</b>'+whole('d'+i,'طلاب',[12,28,52][i],0,1000)+whole('p'+i,'احتمال ٪',[25,50,25][i],1,98)+'</div>').join('')+
 '<details><summary>هل يستحق استطلاع الحجز تكلفته؟</summary><p>قدّر احتمال إشارة حجز قوية داخل كل سيناريو. لو ما عندكش دليل على دقة الاستطلاع، خلّي القيم متساوية.</p><div class="modelFields">'+
 scenarios.map((s,i)=>whole('s'+i,s+' ٪',50,0,100)).join('')+'</div></details>'+
 '<details><summary>حدد أولوياتك · اختياري</summary><p>الصافي هو المتوسط المتوقع، والحماية تعني تحسين أسوأ ١٠٪ من النتائج، والاستيعاب يعني تقليل الطلب غير المخدوم. المقارنات متساوية في البداية.</p><div class="modelFields">'+
 compareLabel('الصافي','الحماية')+compareLabel('الصافي','الاستيعاب')+compareLabel('الحماية','الاستيعاب')+'</div></details>'+
 '<label>اختبار التحمل · أقصى عدد تغيّرات متزامنة<select data-budget><option value="0">بلا تغيّر</option><option value="1">واحد</option><option value="2" selected>اثنان</option><option value="3">الثلاثة معًا</option></select></label><small>انخفاض الطلب ٢٠٪، انخفاض الرسوم ١٠٪، ارتفاع تكلفة المجموعة ١٠٪. نعيد اختبار حد الخسارة في كل حالة.</small>'+
 '<button type="button" data-calculate class="primary">قارن البدائل</button><div class="modelResult" aria-live="polite"></div></details>'
}

function read(panel){
 function value(k){
  const el=panel.querySelector('[data-model="'+k+'"]')
  if(!el.validity.valid)throw Error('راجع خانة '+el.closest('label').textContent+' والحدود المسموحة')
  return el.valueAsNumber
 }
 const series=k=>scenarios.map((_,i)=>value(k+i))
 const input={demand:series('d'),weights:series('p'),limit:value('limit'),capacity:value('capacity')}
 for(const k of ['price','variable','fixed','loss'])input[k]=Math.round(value(k)*100)
 return {input,likelihood:series('s')}
}

function explain(input,likelihood,ratios,budget){
 const robust=robustCapacity(input,budget)
 const {rows,chosen,worstChoice,regretChoice,breakEven,information}=compareCapacity(input)
 const pilot=pilotValue(input,likelihood)
 const name=n=>['عدم التوسّع','فتح مجموعة واحدة','فتح مجموعتين','فتح ثلاث مجموعات'][n]
 const stress=['طلب أقل ٢٠٪','رسوم أقل ١٠٪ مع ثبات الطلب','تكلفة ثابتة أعلى ١٠٪']
 const threshold=breakEven===null||breakEven>input.capacity?'لا تتحقق بالسعة والتكاليف الحالية':units.format(breakEven)+' من الطلاب لكل مجموعة'
 return '<h3>أعلى صافي متوقع ضمن حد الخسارة · '+name(chosen.groups)+'</h3><p>'+money(chosen.mean)+' شهريًا. التعادل عند '+threshold+'. عند التعادل في الصافي نختار عدد مجموعات أقل.</p>'+
 '<h3>الاختيار المتين · '+name(robust.chosen.groups)+'</h3><p>اختبرنا '+robust.states+' حالات. أقل متوسط صافي لهذا الاختيار '+money(robust.chosen.guaranteed)+'، وأسوأ نتيجة منفردة '+money(robust.chosen.floor)+'. فرق الصافي المتوقع عن الاختيار الأساسي '+money(robust.tradeoff)+'.</p>'+
 '<details><summary>مقارنة التحمل</summary>'+robust.rows.map(r=>'<p>'+name(r.groups)+' · أقل متوسط '+money(r.guaranteed)+' · أسوأ نتيجة '+money(r.floor)+(r.eligible?'':' · يتجاوز حد الخسارة')+'</p>').join('')+'<small>هذه حدود للسيناريوهات المحددة فقط. بقية التحليلات تستخدم الافتراضات الأساسية.</small></details>'+
 '<p>لو الأولوية لحماية أسوأ نتيجة · '+name(worstChoice.groups)+'<br>لتقليل أكبر فرصة ربح ضائعة · '+name(regretChoice.groups)+'</p>'+
 rows.map(r=>'<details><summary>'+name(r.groups)+' · '+money(r.mean)+(r.eligible?(r.dominated?' · يوجد بديل أفضل':''):' · خارج حد الخسارة')+'</summary>'+
 '<p>'+scenarios.map((s,i)=>s+' · '+money(r.values[i])).join('<br>')+'</p><p>احتمال الخسارة '+percent(r.lossChance/100)+' · متوسط أسوأ ١٠٪ من النتائج '+money(r.tail)+' · طلب غير مخدوم في المتوسط '+units.format(r.shortage)+(r.eligible?' · أكبر ربح ضائع '+money(r.regret):'')+'</p></details>').join('')+
 '<small>البديل الأفضل لا يقل في المتوسط ولا في النتائج السيئة، ولا يترك طلبًا أكبر دون خدمة، ويتفوق في بند على الأقل.</small>'+
 preferenceText(rows,ratios,name)+
 '<h3>لو تغيّر افتراض واحد</h3>'+sensitivity(input).map((r,i)=>'<p>'+stress[i]+' ← '+name(r.groups)+' · '+money(r.mean)+'</p>').join('')+
 '<h3>قيمة المعلومات</h3><p>الحد الأعلى لفائدة معرفة الطلب مسبقًا '+money(information)+'. فائدة الاستطلاع المتوقعة قبل تكلفته '+money(pilot.value)+'.</p>'+
 pilot.branches.map((b,i)=>b?'<p>إشارة '+(i?'ضعيفة':'قوية')+' ('+percent(b.probability)+') ← '+name(b.groups)+'<br><small>احتمال الطلب بعد الإشارة · '+scenarios.map((x,j)=>x+' '+percent(b.posterior[j])).join('، ')+'</small></p>':'').join('')
}

export function bindPlanner(root){
 const panel=root.querySelector('.decision'),output=panel.querySelector('.modelResult')
 panel.addEventListener('input',()=>{output.textContent='تغيّرت الافتراضات. قارن البدائل مرة أخرى.'})
 panel.querySelector('[data-calculate]').onclick=()=>{
  try{
   const {input,likelihood}=read(panel)
   const ratios=Array.from(panel.querySelectorAll('[data-priority]'),el=>Number(el.value))
   output.innerHTML=explain(input,likelihood,ratios,Number(panel.querySelector('[data-budget]').value))
  }catch(error){output.textContent=error.message}
 }
}
