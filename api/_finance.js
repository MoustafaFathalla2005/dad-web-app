import {renewals} from './_lifecycle.js'
import {day,check,learningReport,roster} from '../public/core.js'
import {payroll} from './_payroll.js'
import {overview,freeze} from './_programs.js'
import {outlook,unusual,forecast,riskSignals,evaluateForecast} from './_insights.js'

const sum=(xs,k)=>xs.reduce((s,x)=>s+(x[k]||0),0)
const ym=()=>day().slice(0,7)
const valid=m=>typeof m==='string'&&/^20\d\d-(0[1-9]|1[012])$/.test(m)
const reason=x=>{check(typeof x==='string'&&x.trim()&&x.length<=120,'أدخل السبب أو البيان');return x.trim()}
const exitReasons=['المواعيد','التكلفة','الانتقال','انتهاء المنهج','تجربة التعلم','سبب آخر','غير معروف']
const labels={withdrawal:'تحديث سبب الانسحاب',close:'إقفال الشهر',reopen:'إعادة فتح الشهر',adjust:'تسوية أجر',schedule:'مواعيد التنبيهات',rate:'اتفاق أجر',allocate:'توزيع مبالغ',approve:'اعتماد حصة',payout:'صرف أجر',pay:'تعديل التحصيل',installment:'تحصيل دفعة',discount:'خصم طالب',cancelPayment:'عكس قيد',expense:'مصروف',reverseExpense:'عكس مصروف',cohort:'بيانات مجموعة',agreement:'اتفاق تدريب',attendance:'اعتماد حصة تدريب',entry:'قيد تدريب',create:'إنشاء تدريب',edit:'تعديل تدريب',archive:'أرشفة أو استعادة تدريب',person:'تسجيل طالب تدريب',enroll:'إلحاق طالب',account:'تسجيل طالب',add:'إضافة طلاب'}
function log(db,user,month,action,subject,note='',amount=null){
 const actor=user==='T'?db.admin||'الأدمن':user==='F'?db.instructor?.name||'المعلم الرئيسي':user==='A'?db.operator?.username||'المساعد':db.privatePeople?.find(p=>p.id===user)?.name||db.teachers?.find(t=>'F:'+t.id===user)?.name||'المعلم'
 db.financeLog??=[]
 db.financeLog.unshift({id:crypto.randomUUID(),month,at:Date.now(),actor,action:labels[action]||action,subject,note,amount})
}
function unlocked(db,m){
 check(valid(m),'اختر شهرًا صحيحًا')
 check(!db.closedMonths?.[m],'الشهر مقفل. يلزم أن يعيد الأدمن فتحه قبل إجراء التعديل.')
}
export function track(db,user,b){
 const program=b.op==='program',school=b.op==='payroll'
 const a=program||school?b.action:b.op
 if(!Object.hasOwn(labels,a)||(!program&&!school&&['edit','account','add'].includes(a)&&!('fee' in b)))return
 if(program&&(a==='attendance'&&!b.complete||a==='person'&&b.role!=='student'))return
 const c=program?db.programs?.find(x=>x.id===b.course):null
 const m=program?(a==='agreement'?b.effective:a==='attendance'?c?.sessions.find(x=>x.id===b.session)?.when.slice(0,7):ym()):a==='reverseExpense'?db.expenses?.find(x=>x.id===b.original)?.month:school||['pay','installment','expense','discount','cancelPayment'].includes(a)?b.month:ym()
 if(!['cohort','add','account'].includes(a)&&!(program&&['create','archive','edit','person','enroll'].includes(a)))unlocked(db,m)
 if(a==='rate'||a==='agreement')check(!Object.keys(db.closedMonths||{}).some(k=>k>=m),'يوجد شهر مقفل يتأثر بالاتفاق')
 const t=school?roster(db).find(t=>t.id===b.teacher):null
 const s=db.students.find(s=>s.id===b.id)
 const subject=String(t?.name||c?.title||s?.name||b.name||b.title||b.batch||'الصفوف').slice(0,120)
 let note=String(b.note||b.title||b.original||b.ref||'').slice(0,120)
 if(a==='rate'||a==='agreement')note=[b.mode||'hour',b.rate||0,'+',b.percent||0,'%'].join(' ')
 if(a==='allocate')note=(b.ids||[]).join('، ').slice(0,120)
 if(a==='approve')note=b.slot||note+' · '+b.minutes+' د'
 if(a==='cohort'||a==='account'||a==='add')note='الشهرية '+(b.fee||0)
 if(program&&['create','edit'].includes(a))note='السعر '+b.price+' · الساعة '+b.rate
 const amount=b.amount!=null?Math.round(Number(b.amount)*100):null
 log(db,user,m,a,subject,note,amount)
}
function report(db,month){
 const school=payroll(db,'T',{action:'report',month})
 const rows=school.rows.map(t=>({id:t.id,name:t.name,unit:'صفوف',subject:t.subject,minutes:t.minutes,income:t.income,wages:t.wages,cost:t.cost,paid:t.paid,left:t.left,net:t.net,bonus:t.bonus,deduction:t.deduction,advance:t.advance}))
 for(const c of overview(db,'T').courses){
  const x=c.finance.months.find(x=>x.month===month)||(!c.archived&&c.start?.slice(0,7)<=month&&c.end?.slice(0,7)>=month?{minutes:0,income:0,cost:0,wages:0,paid:0}:null)
  if(!x)continue
  rows.push({id:c.id,teacherId:c.teacher,name:c.teacherName,unit:'تدريب',subject:c.title,minutes:x.minutes,income:x.income,wages:x.wages,cost:x.cost,paid:x.paid,left:x.wages-x.paid,net:x.income-x.cost-x.wages,bonus:x.bonus,deduction:x.deduction,advance:x.advance})
 }
 const trainings=rows.filter(x=>x.unit==='تدريب')
 const income=school.income+sum(trainings,'income'),cost=school.cost+sum(trainings,'cost'),wages=sum(rows,'wages')
 return {rows,income,cost,wages,net:income-cost-wages,paid:sum(rows,'paid'),left:sum(rows,'left'),unassigned:school.unassigned}
}
function settings(db){return db.financeDays||{collection:5,salary:28}}
export function reminders(db,today=day()){
 const m=today.slice(0,7),n=Number(today.slice(8))
 if(db.closedMonths?.[m])return false
 const dates=settings(db)
 let changed=false
 for(const [k,title] of [['collection','موعد تحصيل الاشتراكات'],['salary','موعد مراجعة وصرف أجور المعلمين']]){
  if(n<dates[k]||db.financeSent?.[k]===m)continue
  db.financeSent??={};db.financeSent[k]=m
  db.events.unshift({kind:'financeDue',role:'system',at:Date.now(),seq:db.sequence=(db.sequence||0)+1,label:title+' · '+m})
  changed=true
 }
 return changed
}
export function finance(db,user,b){
 check(user==='T','للأدمن فقط')
 const {month,action}=b
 check(valid(month))
 const current=db.closedMonths?.[month]
 if(action==='withdrawal'){
  check(month<=ym()&&db.students.some(s=>s.id===b.student)&&typeof b.reason==='string'&&(exitReasons.includes(b.reason)||b.reason===''))
  db.exits??=[]
  const other=db.exits.filter(x=>x.month!==month||x.student!==b.student)
  if(b.reason)other.push({student:b.student,month,reason:b.reason})
  db.exits=other
  log(db,user,month,action,'متابعة الاستمرار',b.reason||'إلغاء تسجيل الانسحاب')
 }else if(action==='close'){
  unlocked(db,month)
  check(month<=ym(),'لا يمكن إقفال شهر قادم')
  if(db.trainingPlans)freeze(db)
  const snapshot=report(db,month)
  check(snapshot.left>=0&&snapshot.rows.every(x=>x.left>=0),'راجع الأرصدة السالبة أولًا')
  db.closedMonths??={}
  const samples=Object.entries(db.closedMonths).filter(([m])=>m<month).sort(([a],[b])=>a.localeCompare(b)).map(([month,x])=>({month,value:x.snapshot.income}))
  const predicted=forecast(samples,month)
  db.closedMonths[month]={at:Date.now(),snapshot,predicted}
  log(db,user,month,action,'الصفوف والتدريبات',reason(b.note),snapshot.net)
 }else if(action==='reopen'){
  check(current,'الشهر مفتوح بالفعل')
  log(db,user,month,action,'الصفوف والتدريبات',reason(b.note),current.snapshot.net)
  delete db.closedMonths[month]
 }else if(action==='schedule'){
  const collection=+b.collection,salary=+b.salary
  check([collection,salary].every(n=>Number.isInteger(n)&&n>=1&&n<=28))
  db.financeDays={collection,salary}
  log(db,user,month,action,'التحصيل والأجور',collection+' / '+salary)
 }else if(action==='adjust'){
  unlocked(db,month)
  const {kind,ref,unit,id}=b
  check(['bonus','deduction','advance'].includes(kind)&&['صفوف','تدريب'].includes(unit))
  check(/^\d{1,7}(\.\d{1,2})?$/.test(String(b.amount))&&+b.amount>0)
  const amount=Math.round(+b.amount*100)
  const r=report(db,month).rows.find(x=>x.id===id&&x.unit===unit)
  check(r&&month<=ym())
  if(kind!=='bonus')check(amount<=r.left,'القيمة تتجاوز الرصيد المتبقي للمعلم')
  db.payChanges??=[]
  check(typeof ref==='string'&&/^[a-f0-9-]{36}$/.test(ref)&&!db.payChanges.some(x=>x.ref===ref),'تم التسجيل من قبل')
  db.payChanges.push({ref,month,unit,id,kind,amount,note:reason(b.note),at:day()})
  log(db,user,month,action,r.name+' · '+r.subject,({bonus:'مكافأة',deduction:'خصم',advance:'سلفة'})[kind]+' · '+b.note,amount)
 }else check(action==='dashboard')
 const closed=db.closedMonths?.[month]
 const history=Object.entries(db.closedMonths||{}).filter(([m])=>m<ym()).sort(([a],[b])=>a.localeCompare(b)).map(([month,x])=>({month,value:x.snapshot.income}))
 const future=outlook(history,ym())
 const costs=outlook(history.map(x=>{const r=db.closedMonths[x.month].snapshot;return {...x,value:r.cost+r.wages}}),ym())
 const week=Date.now()-7*86400000
 const weekly={actions:(db.financeLog||[]).filter(x=>x.at>=week).length,waiting:(db.deskItems||[]).filter(x=>x.state==='انتظار').length,groups:(db.groups||[]).filter(x=>x.members.length>=45).map(x=>x.name)}
 const alerts=unusual((db.financeLog||[]).filter(x=>x.month===month))
 const exits=(db.exits||[]).filter(x=>x.month===month)
 const retention={renewals:renewals(db.students,month),options:exitReasons,students:db.students.map(({id,name,g})=>({id,name,g})),exits}
 const risks=db.students.filter(s=>!s.disabled).map(s=>({name:s.name,reasons:riskSignals(learningReport(db,s))})).filter(s=>s.reasons.length)
 return {...(closed?.snapshot||report(db,month)),month,closed:closed?.at||null,log:(db.financeLog||[]).filter(x=>x.month===month),settings:settings(db),retention,weekly,alerts,future,costs,evaluation:evaluateForecast(history,ym()),prediction:forecast(history,ym()),check:closed?.predicted,risks}
}
