import {inspectUpload} from './_scan.js'
import {contract,basePay,commission,lessonPay,planAt,hourly,currentMonth,checkMonth} from './_contracts.js'
import {check,cleanName,roster,day} from '../public/core.js'
import {preparePart,checkedMaterial} from './_books.js'
const uid=()=>crypto.randomUUID()
const text=(x,n=100)=>{check(typeof x==='string'&&x.trim()&&x.length<=n);return x.trim()}
const amount=x=>{check(/^\d{1,7}(\.\d{1,2})?$/.test(String(x)));return Math.round(Number(x)*100)}
const date=x=>{check(/^\d{4}-\d\d-\d\d$/.test(x)&&new Date(x).toISOString().slice(0,10)===x);return x}
const find=(a,id)=>{const x=a.find(v=>v.id===id);check(x,'العنصر غير موجود');return x}
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0)
function directory(db){
 return [...roster(db).filter(t=>t.active).map(t=>({id:'F:'+t.id,name:t.name,role:'teacher'})),
 ...(db.assistants||[]).filter(a=>a.hash&&!a.disabled).map(a=>({id:'A:'+a.id,name:a.username,role:'helper'})),
 ...(db.privatePeople||[]).map(({id,name,role,username,disabled})=>({id,name,role,username,disabled}))]
}
function access(c,id){
 if(id==='T')return 'admin'
 if(c.teacher===id)return 'teacher'
 if(c.helpers.includes(id))return 'helper'
 if(c.members.includes(id))return 'student'
}
const plans=(db,c)=>db.trainingPlans?.[c.teacher]||{}
const agreement=(db,c,m)=>planAt(plans(db,c),m)||hourly(c.rate)
// One fixed component per training teacher/month. Freeze its course before structural changes.
function fixedItems(db,now){
 const fixed={...db.trainingFixed}
 for(const [teacher,history] of Object.entries(db.trainingPlans||{})){
  const first=Object.keys(history).sort()[0]
  if(!first)continue
  for(let m=first;m<=now;m=new Date(Date.UTC(+m.slice(0,4),+m.slice(5),1)).toISOString().slice(0,7)){
   const key=teacher+'@'+m
   if(fixed[key])continue
   const value=basePay(planAt(history,m))
   if(!value)continue
   const anchor=db.programs.slice().reverse().find(c=>c.teacher===teacher&&!c.archived&&c.start.slice(0,7)<=m&&m<=c.end.slice(0,7))
   if(anchor)fixed[key]={month:m,course:anchor.id,amount:value}
   else if(m<now)fixed[key]={month:m,course:null,amount:0}
  }
 }
 return fixed
}
export function freeze(db){
 db.trainingFixed=fixedItems(db,currentMonth())
}
export function totals(c,db={},fixed=fixedItems(db,currentMonth())){
 const done=c.sessions.filter(s=>s.done)
 const minutes=sum(done,s=>s.minutes)
 const months={}
 const line=m=>months[m]??={month:m,minutes:0,fixed:0,share:0,income:0,work:0,cost:0,paid:0,bonus:0,deduction:0,advance:0}
 for(const s of done){
  const bucket=line(s.when.slice(0,7))
  bucket.minutes+=s.minutes;bucket.work+=s.wage
 }
 for(const l of c.ledger)if(l.student)line(l.at.slice(0,7)).income+=l.amount
 for(const x of Object.values(fixed))if(x.course===c.id)line(x.month).fixed+=x.amount
 for(const l of c.ledger)if(!l.student&&!l.payout)line(l.at.slice(0,7)).cost+=l.amount
 for(const x of db.payChanges||[])if(x.unit==='تدريب'&&x.id===c.id){
  const bucket=line(x.month)
  bucket[x.kind]+=x.amount
  if(x.kind==='advance')bucket.paid+=x.amount
 }
 for(const row of Object.values(months)){
  row.share=commission(agreement(db,c,row.month),row.income)
  row.wages=row.work+row.fixed+row.share+row.bonus-row.deduction
 }
 const wages=sum(Object.values(months),x=>x.wages)
 const balances=c.members.map(id=>({id,due:c.mode==='package'?c.price:sum(done,s=>s.present.includes(id)?c.price:0),paid:sum(c.ledger.filter(l=>l.student===id),l=>l.amount)}))
 const paid=sum(balances,b=>b.paid),due=sum(balances,b=>b.due)
 const cost=sum(c.ledger.filter(l=>!l.student&&!l.payout),l=>l.amount)
 const disbursed=sum(c.ledger.filter(l=>l.payout),l=>l.amount)+sum(Object.values(months),x=>x.advance)
 for(const payment of c.ledger.filter(l=>l.payout)){
  if(payment.parts){for(const part of payment.parts)line(part.month).paid+=part.amount;continue}
  let left=payment.amount
  for(const m of Object.keys(months).sort()){
   const item=months[m],take=Math.min(left,Math.max(0,item.wages-item.paid))
   item.paid+=take;left-=take
  }
 }
 return {months:Object.values(months).sort((a,b)=>b.month.localeCompare(a.month)),minutes,wages,disbursed,remaining:wages-disbursed,paid,due,cost,net:paid-cost-wages,balances}
}
export function overview(db,id){
 const people=directory(db),admin=id==='T'
 const label=k=>people.find(p=>p.id===k)?.name||'حساب غير نشط'
 const now=currentMonth(),fixed=admin?fixedItems(db,now):{}
 const courses=(db.programs||[]).filter(c=>access(c,id)).map(c=>{
  const role=access(c,id),student=role==='student',teach=admin||role==='teacher'
  const info={id:c.id,title:c.title,kind:c.kind,subject:c.subject,description:c.description,start:c.start,end:c.end,archived:c.archived,teacherName:label(c.teacher),role}
  const sessions=c.sessions.filter(s=>!student||!s.done||!s.roster||s.roster.includes(id))
   .map(({id:session,when,minutes,done,present,topic,roster})=>({id:session,when,minutes,done,topic,roster:student?undefined:roster,present:student?present.filter(p=>p===id):present}))
  const materials=c.materials.map(({key,answers,...m})=>({...m,answers:teach?answers:student?answers.filter(a=>a.student===id):[]}))
  const members=c.members.filter(k=>!student||k===id).map(k=>({id:k,name:label(k)}))
  const finance=totals(c,db,fixed)
  return {...info,sessions,materials,members,...(admin?{teacher:c.teacher,helpers:c.helpers,notes:c.notes,price:c.price,mode:c.mode,rate:c.rate,agreement:agreement(db,c,now),history:plans(db,c),now,ledger:c.ledger,finance}:student?{balance:finance.balances.find(x=>x.id===id)}:{})}
 })
 return {admin,courses,people:admin?people:[]}
}
export async function programs(db,id,b,io){
 const admin=id==='T',act=b.action
 if(act==='list')return {read:true}
 db.privatePeople??=[]
 db.programs??=[]
 const people=directory(db)
 const valid=(k,role)=>people.some(x=>x.id===k&&x.role===role&&!x.disabled)
 let code
 if(['person','reset','disable'].includes(act)){
  check(admin)
  const p=act==='person'?{id:'D:'+uid(),name:text(b.name),role:b.role}:find(db.privatePeople,b.person)
  check(['student','teacher','helper'].includes(p.role))
  if(act==='disable'){p.disabled=true;p.hash=null;p.revoked=Date.now()+28800000;return {}}
  if(act==='reset'||p.role!=='student'||b.online){
   p.username=cleanName(text(b.username||p.username,48))
   check(p.username!=='admin'&&!db.privatePeople.some(x=>x.id!==p.id&&x.username===p.username),'اختر اسم مستخدم آخر')
   const issued=await io.issue()
   p.hash=issued.hash;code={username:p.username,password:issued.code}
   p.disabled=false;p.revoked=Date.now()+28800000
  }
  if(act==='person'){
   if(p.role==='student'){
    const c=find(db.programs,b.course)
    check(!c.archived&&!(c.kind==='فردي'&&c.members.length),'المجموعة مغلقة أو الحصة فردية')
    c.members.push(p.id)
   }
   db.privatePeople.push(p)
  }
  return {code}
 }
 if(act==='create'||act==='edit'){
  check(admin)
  const c=act==='edit'?find(db.programs,b.course):{id:uid(),members:[],sessions:[],materials:[],ledger:[],archived:false}
  check(!c.archived&&valid(b.teacher,'teacher'),'اختر معلمًا نشطًا')
  check(Array.isArray(b.helpers)&&b.helpers.every(k=>valid(k,'helper')))
  const start=date(b.start),end=date(b.end)
  check(end>=start&&c.sessions.every(s=>s.when.slice(0,10)>=start&&s.when.slice(0,10)<=end),'راجع تاريخ البداية والنهاية')
  check(['package','session'].includes(b.mode))
  const price=amount(b.price),rate=amount(b.rate)
  if(c.ledger.length||c.sessions.some(s=>s.done))check(c.teacher===b.teacher&&c.price===price&&c.mode===b.mode,'ابدأ دورة جديدة لتغيير المعلم أو التسعير بعد تسجيل حركات')
  const kind=text(b.kind,45)
  check(kind!=='فردي'||c.members.length<=1)
  if(db.trainingPlans){
   freeze(db)
   if(act==='edit'&&Object.values(db.trainingFixed).some(x=>x.course===c.id))check(c.teacher===b.teacher,'لا يمكن نقل تدريب استحق عنه راتب لمعلم آخر')
  }
  Object.assign(c,{title:text(b.title),subject:text(b.subject),kind,teacher:b.teacher,helpers:[...new Set(b.helpers)],description:String(b.description||'').slice(0,1500),notes:String(b.notes||'').slice(0,1000),start,end,mode:b.mode,price,rate})
  if(act==='create')db.programs.unshift(c)
  return {selected:c.id}
 }
 const c=find(db.programs,b.course),role=access(c,id)
 check(role,'لا تملك صلاحية هذه الدورة')
 const teach=admin||role==='teacher'
 if(act==='file'){
  const item=find(c.materials,b.item)
  check(Number.isInteger(b.index)&&item.file?.parts[b.index])
  return {read:true,data:await io.read(item.file.parts[b.index])}
 }
 if(act==='archive'){check(admin);if(db.trainingPlans)freeze(db);c.archived=b.archived===true;return {}}
 check(!c.archived,'الدورة مؤرشفة')
 if(act==='agreement'){
  check(admin,'للأدمن فقط')
  const m=b.effective
  checkMonth(m)
  const next=contract(b)
  const list=db.programs.filter(x=>x.teacher===c.teacher)
  check(!list.some(x=>x.sessions.some(s=>s.done&&s.when.startsWith(m))||x.ledger.some(l=>l.payout&&l.at.startsWith(m))),'اختر الشهر التالي بعد الاعتماد أو الصرف')
  check(!db.trainingFixed?.[c.teacher+'@'+m],'تم تثبيت راتب هذا الشهر. اختر الشهر التالي')
  db.trainingPlans??={}
  db.trainingPlans[c.teacher]??={}
  db.trainingPlans[c.teacher][m]=next
  check(list.every(x=>totals(x,db).remaining>=0),'لا يمكن تخفيض الأجر عن المبلغ المصروف')
 }else if(act==='enroll'){
  check(admin&&valid(b.student,'student')&&!c.members.includes(b.student)&&!(c.kind==='فردي'&&c.members.length))
  c.members.push(b.student)
 }else if(act==='session'){
  check(teach)
  const when=text(b.when,16),minutes=Number(b.minutes)
  check(/T([01]\d|2[0-3]):[0-5]\d$/.test(when)&&date(when.slice(0,10))>=c.start&&when.slice(0,10)<=c.end,'الموعد خارج مدة الدورة')
  check(Number.isInteger(minutes)&&minutes>0&&minutes<=720)
  const time=s=>Date.parse(s+'Z')/60000
  check(!db.programs.some(other=>other.teacher===c.teacher&&!other.archived&&other.sessions.some(s=>time(when)<time(s.when)+s.minutes&&time(s.when)<time(when)+minutes)),'المعلم لديه حصة في هذا الموعد')
  c.sessions.push({id:uid(),topic:text(b.topic),when,minutes,done:false,present:[]})
  c.sessions.sort((a,b)=>a.when.localeCompare(b.when))
 }else if(act==='attendance'){
  const s=find(c.sessions,b.session)
  check(role!=='student'&&!s.done&&s.when.slice(0,10)<=day(),'راجع تاريخ الحصة أو حالة تسجيلها')
  check(Array.isArray(b.present)&&b.present.every(k=>c.members.includes(k)))
  s.present=[...new Set(b.present)]
  if(b.complete){check(teach);s.done=true;s.roster=[...c.members];s.wage=lessonPay(agreement(db,c,s.when.slice(0,7)),s.minutes)}
 }else if(act==='payout'){
  check(admin,'للأدمن فقط')
  const value=amount(b.amount),ref=text(b.ref,50)
  check(!c.ledger.some(l=>l.payout&&l.ref===ref),'هذه الدفعة مسجّلة بالفعل')
  check(value>0&&value<=totals(c,db).remaining,'راجع المتبقي للمعلم')
  const parts=[]
  let left=value
  for(const x of totals(c,db).months.reverse()){
   if(db.closedMonths?.[x.month])continue
   const amount=Math.min(left,Math.max(0,x.wages-x.paid))
   if(amount)parts.push({month:x.month,amount})
   left-=amount
  }
  check(!left,'جزء من المستحقات في شهر مقفل. راجع الإدارة')
  if(db.trainingPlans)freeze(db)
  c.ledger.push({id:uid(),payout:true,parts,ref,amount:value,note:text(b.note),at:day()})
 }else if(act==='entry'){
  check(admin&&(!b.student||c.members.includes(b.student)))
  const value=amount(b.amount)
  check(value>0)
  c.ledger.push({id:uid(),student:b.student||'',amount:value,note:text(b.note),at:day()})
 }else if(act==='part'){
  check(teach)
  const part=preparePart(b,io.mac)
  await inspectUpload(Buffer.from(b.data,'base64'))
  await io.store(part.id,b.data)
  return {read:true,part}
 }else if(act==='material'){
  check(teach&&['lesson','task','exam'].includes(b.kind))
  const m={id:uid(),kind:b.kind,title:text(b.title),body:text(b.body,4000),answers:[]}
  if(b.url){check(new URL(text(b.url,1600)).protocol==='https:');m.url=b.url}
  if(b.file)m.file=await checkedMaterial(b.file,io.mac,io.read)
  if(m.kind==='exam'){
   const lines=text(b.questions,6000).split('\n').map(l=>l.split('|').map(x=>x.trim()))
   for(const line of lines)if(line[5])line[5]=line[5].replace(/[١-٤]/g,d=>String(d.charCodeAt(0)-1632))
   check(lines.length<=50&&lines.every(q=>q.length===6&&q.every(Boolean)&&/^[1-4]$/.test(q[5])),'راجع كل سؤال والاختيارات الأربعة ورقم الإجابة')
   m.questions=lines.map(q=>q.slice(0,5));m.key=lines.map(q=>q[5])
  }
  c.materials.unshift(m)
 }else if(act==='answer'){
  const m=find(c.materials,b.item)
  check(role==='student'&&m.kind!=='lesson'&&!m.answers.some(a=>a.student===id),'تم التسليم بالفعل')
  const a={student:id,at:day()}
  if(m.kind==='exam'){
   check(Array.isArray(b.answers)&&b.answers.length===m.key.length&&b.answers.every(v=>typeof v==='string'&&/^[1-4]$/.test(v)))
   a.choices=b.answers
   a.score=m.key.filter((v,i)=>b.answers[i]===v).length
   a.max=m.key.length
  }else a.body=text(b.body,4000)
  m.answers.push(a)
 }else if(act==='grade'){
  const m=find(c.materials,b.item),a=m.answers.find(a=>a.student===b.student)
  check(teach&&a&&m.kind==='task'&&Number.isInteger(+b.score)&&+b.score>=0&&+b.score<=100)
  a.score=+b.score;a.max=100
 }else check(false)
 return {}
}
