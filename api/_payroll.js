import {basePay,commission,contract,hourly,lessonPay,checkMonth,currentMonth} from './_contracts.js'
import {check,roster,day,grades} from '../public/core.js'
const sum=(items,key)=>items.reduce((n,x)=>n+x[key],0)
const cents=value=>{
 check(/^\d{1,7}(\.\d{1,2})?$/.test(String(value)),'راجع المبلغ')
 return Math.round(Number(value)*100)
}
const note=x=>{check(typeof x==='string'&&x.trim()&&x.length<=120,'أدخل بيانًا مختصرًا');return x.trim()}
const blank=()=>({rates:{},allocation:{},work:[],payments:[]})
function sources(db,month){
 const lines=[]
 const groups=new Map((db.groups||[]).map(x=>[x.id,x]))
 for(const s of db.students){
  for(const [key,value] of Object.entries(s.fees||{})){
   if(!value||typeof value!=='number')continue
   if(key===month)lines.push({id:'s:'+s.id,label:grades[s.g]+' · '+s.name,grade:s.g,income:value*100,cost:0})
   else if(key.endsWith(':'+month)&&key.split(':').length===2&&!/^(discount|due|txn):/.test(key)){
    const group=groups.get(key.split(':')[0])
    lines.push({id:'g:'+key+':'+s.id,label:(group?.name||'مجموعة سابقة')+' · '+s.name,owner:group?.owner|| (group?'F':null),income:value*100,cost:0})
   }
  }
 }
 for(const x of db.expenses||[]){
  if(x.month!==month||x.reversal)continue
  const cost=x.amount+(db.expenses.find(a=>a.reversal===x.id)?.amount||0)
  if(cost)lines.push({id:'e:'+x.id,label:x.title,owner:groups.get(x.batch)?.owner,income:0,cost:cost*100})
 }
 return lines
}
function rateFor(book,month,id){
 for(const m of Object.keys(book).filter(k=>k<=month).sort().reverse()){
  if(Object.hasOwn(book[m].rates,id))return typeof book[m].rates[id]==='number'?hourly(book[m].rates[id]):book[m].rates[id]
 }
 return null
}
export function payroll(db,user,b){
 check(user==='T','للأدمن فقط')
 const {month,action,teacher}=b
 check(/^20\d\d-(0[1-9]|1[012])$/.test(month),'اختر الشهر')
 const book=db.schoolPayroll||{},data=book[month]||blank(),teachers=roster(db)
 const lines=sources(db,month)
 const rate=id=>rateFor(book,month,id)
 const available=(db.slots||[]).filter(s=>s.when.startsWith(month+'-')&&s.when.slice(0,10)<=day()&&!data.work.some(w=>w.id===s.id))
 const build=t=>{
  const work=data.work.filter(w=>w.teacher===t.id),payments=data.payments.filter(p=>p.teacher===t.id)
  const entries=lines.filter(x=>(x.owner||data.allocation[x.id])===t.id)
  const changes=(db.payChanges||[]).filter(x=>x.month===month&&x.unit==='صفوف'&&x.id===t.id)
  const change=k=>sum(changes.filter(x=>x.kind===k),'amount')
  const bonus=change('bonus'),deduction=change('deduction'),advance=change('advance')
  const minutes=sum(work,'minutes'),paid=sum(payments,'amount')+advance,income=sum(entries,'income'),cost=sum(entries,'cost')
  const plan=rate(t.id),fixed=basePay(plan),share=commission(plan,income)
  const wages=sum(work,'wage')+fixed+share+bonus-deduction
  return {id:t.id,name:t.name,subject:t.subject,bonus,deduction,advance,plan,locked:!!(changes.length||db.closedMonths?.[month]||payments.length||work.length||month<currentMonth()&&plan),fixed,share,rate:plan?.rate??null,minutes,wages,paid,left:wages-paid,income,cost,net:income-cost-wages,work,payments,slots:available.filter(s=>(s.owner||'F')===t.id).map(s=>({id:s.id,title:s.title,when:s.when,duration:s.duration}))}
 }
 if(action!=='report'){
  check(!db.closedMonths?.[month],'الشهر مقفل')
  const t=teachers.find(t=>t.id===teacher)
  check(t||action==='allocate'&&teacher==='','اختر المعلم')
  if(action==='allocate'){
   check(Array.isArray(b.ids)&&b.ids.length>0,'حدّد الحركات أولًا')
   for(const id of b.ids){
    const x=lines.find(x=>x.id===id)
    check(x&&!x.owner,'راجع مصدر المبلغ')
    if(teacher)data.allocation[id]=teacher
    else delete data.allocation[id]
   }
  }else if(action==='rate'){
   const next=contract(b)
   if(rate(teacher)||next.mode!=='hour')checkMonth(month)
   if(month<currentMonth())check(!Object.keys(book).some(k=>k>month&&Object.hasOwn(book[k].rates,teacher)),'لا يمكن تغيير شهر سابق')
   check(!build(t).locked,'اختر شهرًا جديدًا بعد آخر حصة أو دفعة')
   data.rates[teacher]=next
  }else if(action==='approve'){
   const plan=rate(teacher)
   check(plan&&plan.rate===b.expected&&(b.expectedMode||'hour')===plan.mode,'راجع أجر الساعة واحفظه قبل الاعتماد')
   let id,minutes,title,when
   if(b.slot){
    const s=available.find(s=>s.id===b.slot&&(s.owner||'F')===teacher)
    check(s,'الحصة معتمدة أو غير متاحة')
    ;({id,title,when,duration:minutes}=s)
   }else{
    when=b.when;id=crypto.randomUUID();title=note(b.title);minutes=Number(b.minutes)
    check(/^20\d\d-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(when)&&when.startsWith(month+'-')&&new Date(when+'Z').toISOString().slice(0,16)===when,'اختر تاريخًا من نفس الشهر')
   }
   check(Number.isInteger(minutes)&&minutes>0&&minutes<=720)
   const start=Date.parse(when+'Z')/60000
   const cairo=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo',dateStyle:'short',timeStyle:'short'}).format(new Date()).replace(' ','T')
   check(when<=cairo&&start+minutes<=Date.parse(cairo+'Z')/60000,'لا تعتمد حصة قبل انتهائها')
   check(!Object.values(book).some(m=>m.work.some(w=>w.teacher===teacher&&Date.parse(w.when+'Z')/60000<start+minutes&&Date.parse(w.when+'Z')/60000+w.minutes>start)),'توجد حصة معتمدة في نفس الوقت')
   data.work.push({id,teacher,when,title,minutes,rate:plan.rate,mode:plan.mode,wage:lessonPay(plan,minutes),manual:!b.slot})
  }else if(action==='payout'){
   const amount=cents(b.amount),ref=note(b.ref)
   check(!data.payments.some(p=>p.ref===ref),'تم تسجيل الدفعة')
   check(month<=currentMonth(),'لا يتم تسجيل صرف لشهر قادم')
   check(amount>0&&amount<=build(t).left,'المبلغ أكبر من المتبقي أو غير صالح')
   data.payments.push({teacher,ref,amount,note:note(b.note),at:day()})
  }else check(false)
  db.schoolPayroll=book;book[month]=data
 }
 const rows=teachers.map(build)
 const pool=lines.filter(x=>!x.owner).map(x=>({...x,teacher:data.allocation[x.id]||''}))
 const income=sum(lines,'income'),cost=sum(lines,'cost'),wages=sum(rows,'wages')
 return {closed:!!db.closedMonths?.[month],rows,pool,month,income,cost,wages,net:income-cost-wages,unassigned:pool.filter(x=>!x.teacher).length}
}