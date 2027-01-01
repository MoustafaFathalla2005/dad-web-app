import {partition,eligibleStudents} from './features/experience/group-plan.js'
export const grades=['الابتدائي','الإعدادي','الثانوي'].flatMap((s,i)=>['الأول','الثاني','الثالث','الرابع','الخامس','السادس'].slice(0,i?3:6).map(x=>x+' '+s))
export const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'})
export const empty=()=>({students:[],exams:[],lessons:[],events:[],slots:[],permissions:[]})
export function check(ok,msg='راجع البيانات المدخلة'){if(!ok)throw Error(msg)}
const str=(s,n=150)=>{check(typeof s==='string'&&s.trim()&&s.length<=n);return s.trim()}
export function cleanName(name){return String(name||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()}
export const allGrades=grades.map((_,i)=>i)
export function roster(db){
 return [{id:'F',name:'Fathalla Omar',username:'fathalla omar',subject:'اللغة العربية',levels:allGrades,billing:true,accounts:true,...db.primary,active:!!db.facultyHash&&!db.primary?.disabled},
 ...(db.teachers||[]).map(({id,name,username,subject,levels,billing,accounts,disabled,hash,listed})=>({id,name,username,subject,levels,billing,accounts,listed,active:!!hash&&!disabled}))]
}
export function linksOf(m){
 if(!m)return []
 return m.links??[{lead:m.lead||'F',limit:m.limit||allGrades,levels:m.levels||allGrades,cap:m.permissions||[],permissions:m.permissions||[]}]
}
export function teachingScope(db,u){
 const admin=u==='T', aide=u==='A', op=db.operator
 const owner=aide?op?.lead||'F':db.instructor?.id||'F'
 const lead=roster(db).find(x=>x.id===owner)
 const base=lead&&!lead.disabled&&(owner==='F'?!db.primary?.disabled:lead.active)?lead.levels:[]
 const levels=admin?allGrades:aide?base.filter(i=>(op?.limit||allGrades).includes(i)&&(op?.levels||allGrades).includes(i)):base
 const grade=x=>!!x&&levels.includes(x.g)
 const resource=x=>grade(x)&&(admin||(x.access?.staff
 ?!!x.access.staff.find(a=>a.id===(aide?'A:'+op?.id:'F:'+owner)&&(!aide||(x.owner||'F')===owner))
 :(x.owner||'F')===owner))
 return {owner,lead,levels,grade,resource}
}
function chooseLevels(list,valid=allGrades){
 check(Array.isArray(list)&&list.every(i=>valid.includes(i)),'الصف خارج النطاق المحدد')
 return [...new Set(list)].sort((a,b)=>a-b)
}
export const audience=(item,p)=>!!item&&!!p&&item.g===p.g&&(!item.recipients||item.recipients.includes(p.id))
export function canOpenMaterial(db,user,item){
 if(!item)return false
 if(!['T','F','A'].includes(user))return audience(item,db.students.find(s=>s.id===user))
 const scope=teachingScope(db,user)
 if(!scope.grade(item))return false
 if(user==='T'||!item.access?.staff)return true
 const key=user==='A'?'A:'+db.operator?.id:'F:'+scope.owner
 return item.access.staff.some(a=>a.id===key)
}
function editRight(item,user,db){
 if(user==='T')return true
 const list=item.access?.staff
 if(!list)return true
 const key=user==='A'?'A:'+db.operator?.id:'F:'+(db.instructor?.id||'F')
 return list.some(x=>x.id===key&&x.edit===true)
}
const published=(item,p)=>!item.access?.results||item.access.results.includes(p.id)
function setAccess(db,item,config,exam){
 check(config&&typeof config==='object')
 const batch=item.batch?db.groups?.find(x=>x.id===item.batch&&x.g===item.g):null
 check(!item.batch||batch,'المجموعة غير متاحة')
 const valid=id=>db.students.some(p=>p.id===id&&p.g===item.g&&(!batch||batch.members.includes(id)))
 const pick=arr=>{
  if(arr===null)return null
  check(Array.isArray(arr)&&arr.every(valid),'طالب من خارج النطاق')
  return [...new Set(arr)]
 }
 const recipients=pick(config.students)??(batch?[...batch.members]:null)
 const results=exam?pick(config.results):null
 if(exam)for(const p of db.students){
  const a=p.work?.[item.id]
  check(!a||a.end||!recipients||recipients.includes(p.id),'انتظر تسليم المحاولات الجارية')
 }
 const owner=item.owner||'F'
 let staff=null
 if(config.staff!==null){
  check(Array.isArray(config.staff))
  const eligible=new Set(roster(db).filter(t=>t.active&&t.levels.includes(item.g)).map(t=>'F:'+t.id))
  for(const a of db.assistants||[])if(!a.disabled&&linksOf(a).some(l=>(item.term&&item.title&&!item.owner||l.lead===owner)&&l.levels.includes(item.g)))eligible.add('A:'+a.id)
  staff=config.staff.map(a=>{check(eligible.delete(a.id),'راجع تكليف فريق التدريس');return {id:a.id,edit:a.edit===true,marks:a.edit===true||a.marks===true}})
 }
 item.access={results,staff}
 if(recipients)item.recipients=recipients
 else delete item.recipients
}
// Per-person policy. Missing entries preserve pre-existing role permissions.
export function office(db,u){
 if(!['F','A'].includes(u))return null
 const scope=teachingScope(db,u)
 const key=u==='F'?'F:'+scope.owner:'A:'+db.operator?.id+':'+scope.owner
 const saved=db.office?.[key]
 if(!saved)return null
 if(!scope.levels.length)return {fees:0,accounts:0,settings:0}
 return saved
}
function configureOffice(db,u,b){
 check(u==='T','للأدمن فقط')
 const valid=new Set()
 for(const t of roster(db))valid.add('F:'+t.id)
 for(const a of db.assistants||[])for(const link of linksOf(a))valid.add('A:'+a.id+':'+link.lead)
 check(valid.has(b.target))
 const next={}
 for(const k of ['fees','accounts','settings']){
  check([0,1,2].includes(b.rights?.[k]))
  next[k]=b.rights[k]
 }
 db.office??={}
 db.office[b.target]=next
}
// Calendar timestamps are Cairo wall-clock values. UTC arithmetic keeps weekly
// repeats at the same local hour even when the server runs in another time zone.
function slotTime(when){
 check(typeof when==='string'&&/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(when),'راجع صيغة الموعد')
 const n=Date.parse(when+'Z')
 check(Number.isFinite(n)&&new Date(n).toISOString().slice(0,16)===when,'تاريخ الموعد غير صحيح')
 return n
}
function checkFreeSlot(db,owner,start,minutes,ignore){
 const end=start+minutes*60000
 for(const x of db.slots){
  if(x===ignore||(x.owner||'F')!==owner)continue
  const other=Date.parse(x.when+'Z')
  check(!(other<end&&other+x.duration*60000>start),'يوجد موعد آخر للمعلم في هذا الوقت')
 }
}
export function act(db,user,b){
 db.slots??=[];db.tasks??=[];
 const username=(v,except)=>{let key=cleanName(v);check(/^[\p{L}\p{N}_. -]{3,48}$/u.test(key),'اسم المستخدم من ٣ إلى ٤٨ حرفًا أو رقمًا');check(![cleanName(db.admin||'Moustafa Fathalla'),'admin','assistant','fathalla omar',db.assistantName].includes(key)&&!roster(db).some(x=>x.username===key)&&!(db.guardians||[]).some(x=>x.username===key)&&!(db.assistants||[]).some(x=>x.username===key)&&!db.students.some(s=>s.id!==except&&s.username===key),'اسم المستخدم محجوز');return key}
 db.permissions??=[]
 const assistant=user==='A',t=user==='T'||user==='F'||assistant,id=()=>crypto.randomUUID(),now=Date.now(),g=b.g
 const p=db.students.find(s=>s.id===(t?b.id:user)),e=db.exams.find(x=>x.id===b.exam)
 const linked=(['upload','markTask'].includes(b.op)?db.tasks.find(x=>x.id===b.task):['cancel','moveSlot'].includes(b.op)?db.slots.find(x=>x.id===b.slot):['submit','grade','permit','askPause','start','close'].includes(b.op)?e:null)
 const scope=teachingScope(db,user), courseOwner=linked?(linked.owner||'F'):user==='T'?(b.owner||'F'):scope.owner
 const batch=b.batch?db.groups?.find(x=>x.id===b.batch):null
 if(b.batch)check(t&&batch&&scope.resource(batch)&&editRight(batch,user,db)&&batch.g===g,'المجموعة غير متاحة')
 const noticeBatch=linked?.batch||batch?.id
 const log=(label,s=p)=>{
 const entry=linked||(b.op==='slot'?db.slots.at(-1):null)||({lesson:db.lessons,exam:db.exams,task:db.tasks,slot:db.slots,resource:db.resources||[],bank:db.bank||[],group:db.groups||[]})[b.op]?.[0]
 db.events.unshift({resourceId:entry?.id,access:entry?.access,seq:db.sequence=(db.sequence||0)+1,role:t?user:'S',
 member:['assign','assistant','instructor'].includes(b.op)?b.member:undefined,
 forHelper:['approveFamily','denyFamily'].includes(b.op)?db.familyRequests?.find(r=>r.id===b.request)?.helper:undefined,batch:noticeBatch,recipients:['lesson','task','slot','exam','cancel','moveSlot','close'].includes(b.op)?entry?.recipients||batch?.members:undefined,owner:batch?.owner||courseOwner,actor:user==='A'?db.operator?.username||'المساعد':user==='T'?'الأدمن':user==='F'?scope.lead.name:'الطالب',kind:b.op==='moveSlot'?'slot':b.op,at:now,label,s:s?.id,g:s?.g??g})
 }
 const rights=office(db,user)
 const moneyOp=['pay','installment','discount','cancelPayment'].includes(b.op)
 const accountOp=['account','edit','add','code'].includes(b.op)
 if(b.op==='officePolicy'){configureOffice(db,user,b);log('تحديث صلاحيات الإدارة',null);return}
 if(rights){
  if(moneyOp)check(rights.fees===2,'المالية للعرض فقط أو غير متاحة')
  if(accountOp){
   check(rights.accounts===2&&!(assistant&&b.op==='code'),'الحسابات للعرض فقط أو غير متاحة')
   if(rights.fees!==2&&['add','account'].includes(b.op))check(b.fee===0,'تحديد الشهرية يحتاج صلاحية المالية')
  }
 }
 if(['F','A'].includes(user)){
 check(!['assistant','instructor','faculty','password'].includes(b.op),'للأدمن فقط')
 if(user==='F'){
 if(!rights&&['edit','code'].includes(b.op))check(scope.lead.accounts,'حسابات الطلاب للأدمن')
 if(!rights&&moneyOp)check(scope.lead.billing,'الحسابات المالية غير متاحة')
 }
 if(b.op!=='assign'){
 check(scope.levels.includes(g),'الصف غير متاح')
 if(b.id)check(scope.grade(p))
 for(const [key,items] of [['exam',db.exams],['lesson',db.lessons],['task',db.tasks],['slot',db.slots]]){
 if(b[key]){const item=items.find(x=>x.id===b[key]);check(scope.resource(item)&&item.g===g&&editRight(item,user,db),'المحتوى خارج نطاقك أو للعرض فقط')}
 }
 }
 }
 if(assistant&&b.op!=='linkFamily'&&!(rights&&(accountOp||moneyOp)))check(allowed(db,b.op==='reviseItem'?b.type:b.op),'ليست لديك صلاحية لهذه العملية')
 check(t||p,'غير مصرح')
 if(b.op==='askPause'||b.op==='permit'){
 check(audience(e,p)&&!e.closed&&!p.work[e.id]?.end)
 p.exceptions??={}
 if(b.op==='askPause'){check(!t&&p.exceptions[e.id]!=='yes');p.exceptions[e.id]='waiting';log('طلب إعفاء من الكاميرا · '+e.title)}
 else{check(t&&p.exceptions[e.id]==='waiting');p.exceptions[e.id]=b.accept?'yes':'no';log((b.accept?'وافق على ':'رفض ')+'إعفاء الكاميرا · '+e.title)}
 return
 }
 if(b.op==='reading'){
  const lesson=db.lessons.find(x=>x.id===b.lesson)
  check(!t&&lesson&&audience(lesson,p))
  const total=Math.min(25,(lesson.text?.match(/[ء-غف-يٱً-ْٰ]+/gu)||[]).filter(w=>/[ء-غف-يٱ]/u.test(w)).length)
  check(total>0&&b.total===total&&Number.isInteger(b.matched)&&b.matched>=0&&b.matched<=total)
  check(!p.readings?.length||now-p.readings[0].at>=10000)
  p.readings=[{title:lesson.title,at:now,total,matched:b.matched,automatic:b.automatic===true},...(p.readings||[]).slice(0,9)]
  return
 }
 if(b.op==='upload'){
 let task=db.tasks.find(x=>x.id===b.task)
 check(!t&&audience(task,p)&&task.deadline>=now&&b.pdfServer,'انتهت المهلة أو الملف غير موجود')
 p.submissions??={}
 check(!p.submissions[task.id],'تم التسليم بالفعل')
 p.submissions[task.id]={pdf:b.pdfServer,at:now};log('سلّم واجب '+task.title);return
 }
 if(['start','submit','draft'].includes(b.op)){
 check(!t&&audience(e,p)&&!e.closed,'الامتحان غير متاح')
 let a=p.work[e.id]
 if(b.op==='start'){if(!a){
 check(!e.opens||now>=e.opens,'لم يبدأ موعد الدخول')
 check(!e.lastEntry||now<e.lastEntry,'انتهت مهلة بدء الامتحان')
 p.work[e.id]={start:now,...(e.shuffle?{variant:'ABC'[crypto.getRandomValues(new Uint32Array(1))[0]%3]}:{})};log('بدأ '+e.title)}return}
 check(a&&!a.end&&now<a.start+e.minutes*60000,'انتهى الوقت أو تم التسليم')
 check(Array.isArray(b.answers)&&b.answers.length===e.q.length)
 if(b.op==='draft'){
 check(b.answers.every((v,i)=>e.q[i].options.length?v===null||Number.isInteger(v)&&v>=0&&v<4:typeof v==='string'&&v.length<=1200))
 a.draft=b.answers;return
 }
 delete a.draft;let score=0
 e.q.forEach((q,i)=>{let v=b.answers[i];if(q.options.length){check(Number.isInteger(v)&&q.options[v]);if(v===q.key)score++}else str(v,1200)})
 Object.assign(a,{answers:b.answers,end:now,score,pending:e.q.some(q=>!q.options.length)})
 log('سلّم '+e.title);return
 }
 check(t,'للمعلم فقط')
 check(Number.isInteger(g)&&grades[g])
 const owner=batch?.owner||(user==='T'?(b.owner||'F'):scope.owner)
 const course=roster(db).find(x=>x.id===owner)
 const stamp={owner,...(b.audioServer?{audio:b.audioServer}:{}),subject:course?.subject,...(batch?{batch:batch.id,groupTitle:batch.name,recipients:[...batch.members]}:{})}
 if(b.op==='shareItem'||b.op==='reviseItem'){
  const collection={lesson:db.lessons,exam:db.exams,task:db.tasks,slot:db.slots,resource:db.resources||[],bank:db.bank||[],group:db.groups||[]}
  check(Object.hasOwn(collection,b.type))
  const item=collection[b.type].find(x=>x.id===b.item&&x.g===g)
  check(item&&scope.resource(item))
  if(b.op==='shareItem'){
   check(user==='T')
   if(['bank','group'].includes(b.type))check(b.access?.students===null)
   if(b.type==='group'&&b.access?.staff)check(b.access.staff.every(a=>!a.id.startsWith('F:')||a.id==='F:'+(item.owner||'F')))
   setAccess(db,item,b.access,b.type==='exam')
   for(const x of db.events)if(x.resourceId===item.id){x.recipients=item.recipients;x.access=item.access}
  }else{
   check(item.access?.staff&&editRight(item,user,db)&&['lesson','exam'].includes(b.type))
   item.title=str(b.title)
   if(b.type==='lesson')item.text=str(b.text,6000)
  }
  log(b.op==='shareItem'?'تعديل المشاركة':'تعديل محتوى',null)
  return
 }
 if(b.access!==undefined){
  check(user==='T'&&['exam','lesson','slot','task'].includes(b.op))
  setAccess(db,Object.assign(stamp,{g}),b.access,b.op==='exam')
 }
 if(batch&&['exam','lesson','slot','task'].includes(b.op))check(batch.members.length,'أضف طلابًا للمجموعة أولًا')
 const kind=b.kind??(b.lesson?'lesson':'final')
 if(b.op==='exam'){
  for(const n of [b.opens,b.lastEntry])check(n==null||Number.isSafeInteger(n)&&n>0&&n<8640000000000000,'راجع موعد الامتحان')
  check(!b.lastEntry||b.lastEntry>Math.max(now,b.opens||0),'يجب أن يكون آخر دخول بعد فتح الامتحان وفي المستقبل')
  check(['lesson','comprehensive','final'].includes(kind),'اختر نوع الامتحان')
  check(course?.levels.includes(g),'المعلم غير متاح لهذا الصف')
  check((kind==='lesson')===!!b.lesson,'اختر الدرس المطلوب')
  const ids=b.coverage??[]
  check(Array.isArray(ids)&&new Set(ids).size===ids.length,'راجع الدروس المختارة')
  check(kind==='comprehensive'?ids.length>=2:!ids.length,'اختر درسين على الأقل للامتحان الشامل')
  for(const lid of b.lesson?[b.lesson]:ids){
   const l=db.lessons.find(x=>x.id===lid)
   check(l&&l.g===g&&(l.owner||'F')===owner&&(!l.batch||l.batch===batch?.id),'اختر دروسًا لنفس المعلم والصف والمجموعة')
  }
 }
 if(b.op==='autoGroups'){
  check((user==='T'||user==='F')&&!b.batch&&b.owner===owner&&course?.active&&course.levels.includes(g),'اختر معلمًا متاحًا للصف')
  const rows=partition(b.members,b.capacity,b.prefix)
  const groups=db.groups||[]
  const available=new Set(eligibleStudents(db.students,groups,g,owner).map(s=>s.id))
  check(b.members.every(member=>available.has(member)),'تغيّرت قائمة الطلاب. حدّث الصفحة وأعد المعاينة')
  const names=new Set(groups.filter(c=>c.owner===owner&&c.g===g).map(c=>cleanName(c.name)))
  check(rows.every(row=>!names.has(cleanName(row.name))),'اسم مجموعة مستخدم. غيّر الاسم وأعد المعاينة')
  const created=rows.map(row=>({...row,id:id(),g,owner,fee:0}))
  db.groups=groups.concat(created)
  log('توزيع '+b.members.length+' طالب على '+rows.length+' مجموعات جديدة',null)
  return
 }
 if(b.op==='cohort'){
 check(user==='T'||user==='F')
 check(course?.active&&course.levels.includes(g),'اختر معلمًا نشطًا لهذا الصف')
 check(Array.isArray(b.members)&&b.members.every(id=>db.students.some(x=>x.id===id&&x.g===g)))
 check(Number.isInteger(b.fee)&&b.fee>=0&&b.fee<=100000)
 const name=str(b.name,70)
 db.groups??=[]
 check(!db.groups.some(x=>x.id!==batch?.id&&x.g===g&&x.owner===owner&&cleanName(x.name)===cleanName(name)),'اسم المجموعة مستخدم')
 const record=batch||{id:id(),g,owner}
 if(user==='F'&&!(rights?rights.fees===2:scope.lead.billing))b.fee=batch?.fee??0
 if(!batch)db.groups.push(record)
 Object.assign(record,{name,members:[...new Set(b.members)],fee:b.fee})
 log((batch?'تعديل مجموعة · ':'إنشاء مجموعة · ')+name,null)
 return
 }
 if(b.op==='reverseExpense'){
 check(user==='T')
 const source=db.expenses?.find(x=>x.id===b.original)
 check(source&&!source.reversal&&!db.expenses.some(x=>x.reversal===source.id),'تم عكس المصروف سابقًا')
 db.expenses.unshift({id:id(),reversal:source.id,...(source.batch?{batch:source.batch}:{}),at:now,amount:-source.amount,title:'عكس مصروف · '+source.title,month:source.month})
 log('عكس مصروف',null);return
 }
 if(b.op==='expense'){
 check(user==='T'&&Number.isSafeInteger(b.amount)&&b.amount>0&&b.amount<=10000000&&/^20\d\d-(0[1-9]|1[012])$/.test(b.month))
 db.expenses??=[]
 check(!db.expenses.some(x=>x.ref===b.ref),'تم التسجيل بالفعل')
 db.expenses.unshift({...(batch?{batch:batch.id}:{}),ref:str(b.ref,50),id:id(),title:str(b.title),month:b.month,at:now,amount:b.amount})
 log('تسجيل مصروف',null);return
 }
 if(['exam','lesson','task','slot'].includes(b.op)){
 check(course?.levels.includes(g),'حدد مدرسًا لهذا الصف')
 if(b.lesson)check(db.lessons.some(x=>x.id===b.lesson&&(x.owner||'F')===owner&&x.g===g),'اختر مدرس الدرس نفسه')
 }
 switch(b.op){
 case 'resource':{
 check(user==='T'&&[1,2].includes(b.term))
 let source
 if(b.verifiedFile)source={file:b.verifiedFile}
 else{
  const url=new URL(str(b.url,1600))
  check(url.protocol==='https:'&&!url.username&&!url.password)
  source={url:url.href}
 }
 db.resources??=[]
 db.resources.unshift({g,id:id(),title:str(b.title),...source,term:b.term,external:!!b.external,notes:!!b.notes})
 break}
 case 'dropResource':check(user==='T');db.resources=db.resources?.filter(x=>x.id!==b.item)||[];break
 case 'linkFamily':case 'approveFamily':case 'denyFamily':{
 familyLink(db,user,b,scope,p,now,id)
 log(b.op==='denyFamily'?'رفض طلب ولي الأمر':user==='A'?'طلب موافقة على ربط ولي أمر':'ربط ولي أمر بالطالب')
 break}
 case 'guardian':{
 check(user==='T'||user==='F'&&!b.member&&!b.disable&&b.rotate&&Array.isArray(b.children)&&b.children.every(i=>canLink(db,scope.owner,db.students.find(x=>x.id===i))))
 db.guardians??=[]
 let a=db.guardians.find(x=>x.id===b.member)
 if(!a){check(!b.member&&b.rotate&&b.hashServer);a={id:id(),username:username(b.username)};db.guardians.push(a)}
 if(!b.disable){
 check(Array.isArray(b.children)&&b.children.length&&b.children.every(i=>db.students.some(s=>s.id===i)),'اختر طالبًا واحدًا على الأقل')
 a.children=[...new Set(b.children)];a.name=str(b.name,70)
 }
 if(b.disable||b.rotate){a.revoked=now+28800000;a.disabled=!!b.disable;a.hash=b.disable?null:b.hashServer}
 if(b.member)for(const r of db.familyRequests||[])if(r.guardian===a.id&&r.status==='waiting')r.status='cancelled'
 log(user==='F'?'إنشاء حساب ولي أمر':'تحديث حساب ولي أمر',null);break}
 case 'bank':{
 check(user==='T'||user==='F'||assistant&&allowed(db,'grade'))
 check(course?.levels.includes(g)&&Array.isArray(b.questions)&&b.questions.length>0&&b.questions.length<=50)
 db.bank??=[]
 for(const q of b.questions){
 check(Array.isArray(q.options)&&[0,4].includes(q.options.length))
 if(q.options.length)check(Number.isInteger(q.key)&&q.key>=0&&q.key<4)
 check(['سهل','متوسط','متقدم'].includes(q.level)&&[1,2].includes(q.term))
 const text=str(q.text,600)
 check(!db.bank.some(x=>x.text===text&&x.owner===owner&&x.g===g&&x.term===q.term),'يوجد سؤال مكرر في نفس الترم')
 db.bank.unshift({...stamp,g,id:id(),text,options:q.options.map(v=>str(v,250)),key:q.options.length?q.key:null,unit:str(q.unit,100),level:q.level,term:q.term})
 }
 log('إضافة أسئلة للبنك',null);break}
 case 'archiveQuestion':{
 check(user==='T'||user==='F'||assistant&&allowed(db,'grade'))
 const item=db.bank?.find(x=>x.id===b.item)
 check(scope.resource(item)&&item.g===g&&editRight(item,user,db))
 item.archived=!item.archived;break}
 case 'instructor':{
 check(user==='T')
 db.teachers??=[]
 let h
 if(b.member==='F')h=db.primary??={}
 else{
 h=db.teachers.find(x=>x.id===b.member)
 if(!h){check(!b.member&&b.rotate&&b.hashServer);h={id:id(),username:username(b.username)};db.teachers.push(h)}
 }
 if(!b.disable){
 h.name=b.member==='F'?'Fathalla Omar':str(b.name,70)
 if(typeof b.listed==='boolean')h.listed=b.listed
 h.billing=b.billing===true;h.accounts=b.accounts===true;h.subject=str(b.subject,60);h.levels=chooseLevels(b.levels)
 check(h.levels.length,'اختر صفًا واحدًا على الأقل')
 }
 if(b.disable||b.rotate){
 h.disabled=!!b.disable;h.revoked=now+28800000
 if(b.member==='F'){db.facultyHash=b.disable?null:b.hashServer;delete db.facultySalt;db.facultyRevoked=h.revoked}
 else h.hash=b.disable?null:b.hashServer
 }
 log('تحديث حساب المعلم · '+h.name,null);break}
 case 'assign':{
 check(user==='F')
 const m=db.assistants?.find(x=>x.id===b.member&&!x.disabled)
 const links=linksOf(m),link=links.find(x=>x.lead===scope.owner)
 check(link,'المساعد غير مكلّف معك')
 link.levels=chooseLevels(b.levels,scope.levels.filter(i=>link.limit.includes(i)))
 if(b.permissions!==undefined){
 check(Array.isArray(b.permissions)&&b.permissions.every(k=>link.cap.includes(k)),'هذه المهمة غير مفوّضة')
 link.permissions=[...new Set(b.permissions)]
 }
 m.links=links
 log((link.levels.length?'تعديل تكليفك في '+link.levels.map(i=>grades[i]).join('، '):'إيقاف تكليفك مؤقتًا'),null);break}
 case 'task':{
 check(Number.isSafeInteger(b.deadline)&&b.deadline>now,'اختر موعدًا مستقبليًا')
 db.tasks.unshift({...stamp,id:id(),g,title:str(b.title),text:str(b.text,4000),pdf:b.pdfServer||'',deadline:b.deadline})
 log('نشر واجب '+b.title,null);break}
 case 'account':{
 const key=username(b.username)
 const s={id:id(),g,enrolledBy:user==='F'?scope.owner:undefined,name:str(b.name,70),username:key,hash:b.hashServer,days:{},work:{},note:'',fees:{},fee:b.fee}
 check(Number.isInteger(s.fee)&&s.fee>=0&&s.fee<=100000)
 check(db.students.filter(x=>x.g===g).length<50,'الصف مكتمل')
 db.students.push(s);log('إنشاء حساب',s);break}
 case 'assistant':
 check(user==='T'&&Array.isArray(b.permissions)&&b.permissions.every(x=>Object.hasOwn(permissions,x)))
 if(b.member!==undefined){
 db.assistants??=[]
 let member=db.assistants.find(x=>x.id===b.member)
 if(!member){
 check(!b.member&&b.rotate&&b.hashServer,'اختر حسابًا أو أنشئ حسابًا جديدًا')
 let key=username(b.username)
 member={id:id(),username:key};db.assistants.push(member)
 }
 if(!b.disable){
 const proposed=b.links??[{lead:b.lead||'F',limit:b.levels,cap:b.permissions}]
 check(Array.isArray(proposed)&&proposed.length&&new Set(proposed.map(x=>x.lead)).size===proposed.length,'اختر معلّمًا واحدًا على الأقل')
 const old=member.links||[]
 member.links=proposed.map(x=>{
 const lead=roster(db).find(t=>t.id===x.lead)
 check(lead&&Array.isArray(x.cap)&&x.cap.every(k=>Object.hasOwn(permissions,k)))
 const limit=chooseLevels(x.limit??lead.levels,lead.levels)
 check(limit.length,'اختر صفًا واحدًا على الأقل لكل معلّم')
 const cap=[...new Set(x.cap)],prev=old.find(y=>y.lead===x.lead)
 const levels=prev&&!x.reset?prev.levels.filter(i=>limit.includes(i)):b.delegated?[]:[...limit]
 const rights=prev&&!x.reset?prev.permissions.filter(k=>cap.includes(k)):[...cap]
 return {lead:x.lead,limit,levels,cap,permissions:rights}
 })
 }
 if(b.disable||b.rotate){member.revoked=now+28800000;member.disabled=!!b.disable;member.hash=b.disable?null:b.hashServer}
 log('تحديث حساب المساعد · '+member.username,null);break
 }
 db.permissions=b.permissions
 if(b.rotate&&b.username&&cleanName(b.username)!==(db.assistantName||'assistant'))db.assistantName=username(b.username)
 if(b.disable)delete db.assistantHash
 else if(b.hashServer)db.assistantHash=b.hashServer
 log('تحديث صلاحيات المساعد',null);break
 case 'slot':{
 const start=slotTime(b.when)
 check(Number.isInteger(b.duration)&&b.duration>=5&&b.duration<=360)
 check(!b.target||db.students.some(s=>s.g===g&&s.id===b.target&&(!batch||batch.members.includes(s.id))))
 const repeat=b.repeat??1
 check(Number.isInteger(repeat)&&repeat>=1&&repeat<=40)
 const title=str(b.title),place=b.place?str(b.place):''
 const additions=Array.from({length:repeat},(_,week)=>{
  const n=start+604800000*week
  const when=new Date(n).toISOString().slice(0,16)
  check(when.startsWith('20')&&!db.closedMonths?.[when.slice(0,7)],'راجع تاريخ التكرار والشهور المقفلة')
  checkFreeSlot(db,owner,n,b.duration)
  return {...stamp,id:id(),title,g,when,duration:b.duration,target:b.target||'',place}
 })
 db.slots.push(...additions)
 log('إضافة موعد '+title,b.target?db.students.find(s=>s.id===b.target):null);break}
 case 'moveSlot':{
 const x=linked
 check(t&&x&&x.g===g&&x.when===b.previous,'الموعد تغيّر. حدّث الجدول أولًا')
 const when=b.when,n=slotTime(when)
 check(when!==x.when,'اختر موعدًا مختلفًا')
 for(const key of [when.slice(0,7),x.when.slice(0,7)]){
  const ledger=db.schoolPayroll?.[key]
  check(!ledger?.work?.some(w=>w.id===x.id)&&!ledger?.closed&&!db.closedMonths?.[key],'راجع اعتماد الأجور وإقفال الشهر')
 }
 checkFreeSlot(db,x.owner||'F',n,x.duration,x)
 x.when=when
 log('نقل '+x.title+' إلى '+when.replace('T',' '),x.target?db.students.find(s=>s.id===x.target):null)
 break}
 case 'cancel':{
 let i=db.slots.findIndex(x=>x.id===b.slot&&x.g===g);check(i>=0)
 const month=db.slots[i].when.slice(0,7)
 check(!db.closedMonths?.[month]&&!db.schoolPayroll?.[month]?.work?.some(w=>w.id===b.slot),'تم اعتماد هذه الحصة ضمن الأجور')
 let [slot]=db.slots.splice(i,1);log('إلغاء موعد '+slot.title,slot.target?db.students.find(s=>s.id===slot.target):null);break}
 case 'add':check(Array.isArray(b.names)&&b.names.length&&db.students.filter(x=>x.g===g).length+b.names.length<=50,'الحد الأقصى ٥٠ طالبًا في الصف')
 for(let name of b.names){let s={name:str(name,70),id:id(),g,enrolledBy:user==='F'?scope.owner:undefined,fee:b.fee,days:{},fees:{},work:{},note:''};check(Number.isInteger(s.fee)&&s.fee>=0&&s.fee<=100000);db.students.push(s);log('انضم للصف',s)}break
 case 'lesson':check(!b.url||/^https:\/\/[^\s]+$/i.test(str(b.url,1200)));db.lessons.unshift({...stamp,review:!!b.review,url:b.url||'',pdf:b.pdfServer||'',id:id(),g,title:str(b.title),text:str(b.text,6000),at:now});log('نشر درس '+b.title,null);break
 case 'exam':check(Array.isArray(b.q)&&b.q.length&&b.q.length<=50&&Number.isInteger(b.minutes)&&b.minutes>0&&b.minutes<=240)
 let q=b.q.map(x=>{check(Array.isArray(x.options)&&[0,4].includes(x.options.length));if(x.options.length)check(Number.isInteger(x.key)&&x.options[x.key]);return {text:str(x.text,600),options:x.options.map(v=>str(v,250)),key:x.key}})
 check(!b.lesson||db.lessons.some(l=>l.id===b.lesson&&l.g===g));db.exams.unshift({...stamp,...(b.slicesServer?{slices:b.slicesServer}:{}),lesson:b.lesson||'',kind,opens:b.opens||null,lastEntry:b.lastEntry||null,shuffle:b.shuffle===true,coverage:b.coverage||[],final:kind==='final',g,q,title:str(b.title),id:id(),minutes:b.minutes,at:now});log('نشر امتحان '+b.title,null);break
 case 'close':check(e&&e.g===g);e.closed=!e.closed;log((e.closed?'أغلق ':'فتح ')+e.title,null);break
 case 'roll':check(/^20\d\d-\d\d-\d\d$/.test(b.date)&&b.date<=day()&&new Date(b.date).toISOString().startsWith(b.date))
 const attendanceKey=batch?batch.id+':'+b.date:b.date
 for(let s of db.students.filter(x=>x.g===g&&(!batch||batch.members.includes(x.id)))){let v=b.values[s.id];if(v===undefined||s.days[attendanceKey]===v)continue;check(['حاضر','غائب','بعذر',''].includes(v));s.days[attendanceKey]=v;log((v||'إلغاء التسجيل')+' · '+b.date,s)}break
 default:check(p&&p.g===g)
 if(b.op==='edit'){
 p.name=str(b.name,70);p.username=username(b.username,p.id);p.disabled=!!b.disabled
 if(p.disabled)p.revoked=now+28800000
 log('تحديث الحساب')
 }
 else if(b.op==='markTask'){
 const task=db.tasks.find(x=>x.id===b.task&&x.g===g),sub=p.submissions?.[task?.id]
 check(sub&&Number.isInteger(b.score)&&b.score>=0&&b.score<=100)
 sub.score=b.score;sub.comment=str(b.comment,1000);log('تقييم واجب '+task.title)
 }
 else if(['pay','installment','discount','cancelPayment'].includes(b.op)){
 check(/^20\d\d-(0[1-9]|1[012])$/.test(b.month)&&(!batch||batch.members.includes(p.id)||b.op==='cancelPayment'))
 const key=(batch?batch.id+':':'')+b.month, fees=p.fees
 const paid=fees[key]||0,cut=fees['discount:'+key]||0,fee=fees['due:'+key]??batch?.fee??p.fee
 const ref=b.op==='pay'?id():str(b.ref,50)
 check(/^[a-zA-Z0-9-]+$/.test(ref)&&!fees['txn:'+ref],'تم تسجيل العملية من قبل')
 let amount=b.amount,kind=b.op
 if(kind==='cancelPayment'){
 check(user==='T','إلغاء العمليات للأدمن فقط')
 const original=fees['txn:'+b.original]
 check(original&&original.key===key&&!original.reversal&&!Object.values(fees).some(x=>x?.reversal===b.original),'لا يمكن إلغاء هذه العملية')
 amount=-original.amount;kind=original.kind
 }else{
 check(Number.isInteger(amount)&&amount>=0&&amount<=100000)
 if(kind==='pay'){amount-=paid;kind='adjustment'}
 else check(amount>0)
 }
 const reduced=kind==='discount',next=paid+(reduced?0:amount),discount=cut+(reduced?amount:0)
 check(next>=0&&discount>=0&&next+discount<=fee,'راجع الرصيد والخصم قبل تسجيل العملية')
 if(amount===0)return
 fees[key]=next;fees['discount:'+key]=discount;fees['due:'+key]=fee
 const actor=user==='T'?db.admin||'Moustafa Fathalla':user==='A'?db.operator?.username||'المساعد':scope.lead.name
 fees['txn:'+ref]={ref,...(user==='T'&&kind==='discount'&&b.invite?{invite:b.invite}:{}),no:db.receiptNo=(db.receiptNo||0)+1,key,month:b.month,batch:batch?.id,group:batch?.name,actor,at:now,kind,amount,balance:fee-next-discount,reversal:b.op==='cancelPayment'?b.original:undefined}
 log((reduced?'خصم ':'حركة مالية ')+amount+' ج.م · '+b.month)
 }
 else if(b.op==='note'){if(scope.owner==='F')p.note=str(b.note,1500);else{p.notes??={};p.notes[scope.owner]=str(b.note,1500)};log('تحديث الملاحظات')}
 else if(b.op==='grade'){check(e&&e.g===p.g);let a=p.work[e.id];check(a?.end&&typeof b.feedback==='string'&&b.feedback.length<=800);a.score=e.q.reduce((n,q,i)=>n+Number(q.options.length?q.key===a.answers[i]:b.correct.includes(i)),0);a.correct=b.correct;a.pending=false;a.feedback=b.feedback;log('تصحيح '+e.title)}
 else if(b.op==='code'){p.username=username(b.username||p.username||'student-'+p.id.slice(0,8),p.id);p.hash=b.hash;log('إصدار رمز دخول')}
 else check(false)
 }
}
export const permissions={monitor:'مراقبة الامتحان والبت في طلبات الكاميرا',roll:'تسجيل الحضور',slot:'إدارة المواعيد',lesson:'نشر الدروس والمراجعات',grade:'الامتحانات والتصحيح وبنك أسئلة المراجعة',pay:'عرض وتسجيل الشهرية',note:'ملاحظات الطلاب'}
export function allowed(db,op){return (db.operator?.permissions??db.permissions)?.includes(({installment:'pay',discount:'pay',task:'grade',markTask:'grade',permit:'monitor',cancel:'slot',moveSlot:'slot',exam:'grade',bank:'grade',archiveQuestion:'grade',close:'grade'})[op]||op)}
export function view(db,u){
 const teacher=u==='T'||u==='F',assistant=u==='A',staff=teacher||assistant
 const rights=office(db,u)
 const can=op=>rights&&op==='pay'?!!rights.fees:teacher||assistant&&allowed(db,op)
 const seeFees=rights?!!rights.fees:teacher?u==='T'||!!teachingScope(db,u).lead?.billing:assistant&&can('pay')
 const scope=teachingScope(db,u),admin=u==='T'
 const groups=(db.groups||[]).filter(x=>staff?scope.resource(x):x.members.includes(u)).map(x=>{
 const {members,fee,access,...meta}=x
 return {...meta,...(admin?{access}:staff?{readOnly:!editRight(x,u,db)}:{}),...(staff?{members}:{}),...(seeFees?{fee}:{})}
 })
 const visibleKeys=map=>Object.fromEntries(Object.entries(map||{}).filter(([key,v])=>{
 const parts=(typeof v==='object'&&v?v.key:key).replace(/^(discount|due):/,'').split(':')
 return parts.length===1||groups.some(x=>x.id===parts[0])
 }))
 const canSeeMarks=item=>!item.access?.staff||item.access.staff.some(a=>a.id===(assistant?'A:'+db.operator?.id:'F:'+scope.owner)&&(a.edit||a.marks))
 const filtered=(data,items)=>Object.fromEntries(Object.entries(data||{}).filter(([key])=>items.some(item=>item.id===key&&scope.resource(item)&&canSeeMarks(item))))
 let students=db.students.filter(s=>staff?scope.grade(s):s.id===u).map(({hash,revoked,encrypted,...s})=>{
 if(staff&&!admin){
 delete s.readings
 s.days=visibleKeys(s.days);s.fees=visibleKeys(s.fees);s.work=filtered(s.work,db.exams);s.exceptions=filtered(s.exceptions,db.exams)
 s.submissions=filtered(s.submissions,db.tasks||[])
 }
 if(scope.owner!=='F')s.note=s.notes?.[scope.owner]||''
 delete s.notes;delete s.enrolledBy
 if(!can('note'))delete s.note
 if(!seeFees){delete s.fees;delete s.fee}
 if(assistant&&!can('grade')){s.work=can('monitor')?Object.fromEntries(Object.entries(s.work).map(([k,v])=>[k,{start:v.start,end:v.end}])):{};delete s.submissions}
 if(!staff){
 delete s.days
 s.work=Object.fromEntries(Object.entries(s.work||{}).flatMap(([key,a])=>{
  const item=db.exams.find(e=>e.id===key)
  if(!audience(item,s))return []
  return [[key,a.end&&!published(item,s)?{start:a.start,end:a.end,pending:true,withheld:true}:a]]
 }))
 s.submissions=Object.fromEntries(Object.entries(s.submissions||{}).filter(([id])=>db.tasks?.some(t=>t.id===id&&audience(t,s))))
 }
 if(rights?!rights.accounts:assistant||u==='F'&&!scope.lead.accounts)delete s.username
 if(assistant&&!can('monitor'))delete s.exceptions
 return s})
 check(staff||students.length,'انتهت الجلسة')
 let match=x=>staff?scope.resource(x):audience(x,students[0])
 const safe=x=>{if(admin)return x;const {access,recipients,...rest}=x;return staff?{...rest,recipients,accessibleEdit:!!access?.staff&&editRight(x,u,db),hideMarks:!canSeeMarks(x),readOnly:!editRight(x,u,db)}:rest}
 let events=staff?db.events.filter(x=>admin||x.kind!=='officePolicy'&&scope.resource(x)&&(!['pay','discount','installment','cancelPayment','expense','reverseExpense'].includes(x.kind)||admin||!['expense','reverseExpense'].includes(x.kind)&&seeFees)&&!['guardian','assistant','assign','instructor'].includes(x.kind)&&(teacher||x.kind&&allowed(db,x.kind))).slice(0,2000).map(({access,...x})=>x):[]
 const delegated=u==='F'?(db.assistants||[]).filter(x=>!x.disabled).flatMap(m=>{
 const link=linksOf(m).find(l=>l.lead===scope.owner)
 return !link?[]:[{id:m.id,name:m.username,limit:link.limit.filter(i=>scope.levels.includes(i)),levels:link.levels.filter(i=>scope.levels.includes(i)),cap:link.cap,permissions:link.permissions}]
 }):[]
 const contexts=assistant?roster(db).filter(t=>t.active&&linksOf(db.assistants?.find(m=>m.id===db.operator?.id)).some(link=>link.lead===t.id)).map(({id,name,subject})=>({id,name,subject})):[]
 return {programAccess:admin||staff&&(db.programs||[]).some(c=>teacher?c.teacher==='F:'+scope.owner:c.helpers.includes('A:'+db.operator?.id)),familyAccess:familyAccess(db,u,scope),resources:(db.resources||[]).filter(x=>canOpenMaterial(db,u,x)).map(safe),guardians:admin?(db.guardians||[]).map(({id,name,username,children,disabled})=>({id,name,username,children,disabled})):[],
 bank:can('grade')?(db.bank||[]).filter(scope.resource).map(safe):[],groups,expenses:admin?db.expenses||[]:[],inbox:inbox(db,u),contexts,context:assistant?scope.owner:undefined,office:admin?db.office||{}:rights,billing:rights?!!rights.fees:admin||u==='F'&&!!scope.lead.billing,accounts:rights?rights.accounts===2:admin||u==='F'&&!!scope.lead.accounts,delegated,teachers:admin?roster(db):[],levels:staff?scope.levels:[students[0].g],groupOwner:u==='F'?scope.owner:undefined,instructor:u==='F'?scope.lead.name:undefined,subject:staff&&!admin?scope.lead?.subject:undefined,
 members:admin?(db.assistants||[]).map(m=>({id:m.id,username:m.username,disabled:m.disabled,links:linksOf(m)})):[],facultyActive:admin&&!!db.facultyHash,hasMonitor:!staff&&((db.assistants||[]).some(x=>!x.disabled&&linksOf(x).some(l=>l.levels.includes(students[0]?.g)&&l.permissions.includes('monitor')))||!!db.assistantHash&&canMonitor(db)),isAdmin:u==='T',faculty:u==='F',teacher,assistant,admin:admin?db.admin||'Moustafa Fathalla':undefined,assistantName:assistant?db.operator?.username||db.assistantName||'assistant':undefined,tasks:assistant&&!can('grade')?[]:(db.tasks||[]).filter(match).map(safe),permissions:assistant?db.operator?.permissions||db.permissions||[]:[],assistantActive:admin&&!!db.assistantHash,students,events,
 slots:(db.slots||[]).filter(x=>match(x)&&(staff||!x.target||x.target===u)).map(safe),
 lessons:db.lessons.filter(match).map(safe),exams:assistant&&!can('grade')&&!can('monitor')?[]:db.exams.filter(match).map(e=>assistant&&!can('grade')?{...safe(e),q:[],count:e.q.length}:staff?safe(e):{...safe(e),...(e.closed&&students[0].work[e.id]?.end&&!students[0].work[e.id].pending?{missed:e.q.flatMap((q,i)=>q.options.length&&q.key!==students[0].work[e.id].answers?.[i]?[i]:[])}:{}),q:students[0].work[e.id]?e.q.map(({key,...q})=>q):[],count:e.q.length})}
}
function canMonitor(db){return allowed(db,'monitor')}

function reader(db,u){
 return u==='F'?teachingScope(db,u).owner:u==='A'?'A:'+ (db.operator?.id||'legacy')+':'+teachingScope(db,u).owner:u
}
export function dismissNotice(db,u,seq){
 const key=reader(db,u)
 check(Number.isInteger(seq)&&inbox(db,u).some(x=>x.seq===seq))
 db.dismissed??={}
 db.dismissed[key]=[seq,...(db.dismissed[key]||[])].slice(0,60)
}
// Positive IDs mark individual reads. Negative IDs reopen items below the read-all cursor.
function isUnread(db,key,seq,seen){
 const overrides=db.readItems?.[key]||[]
 return seq>seen?!overrides.includes(seq):overrides.includes(-seq)
}
export function inbox(db,u){
 const hidden=new Set(db.dismissed?.[reader(db,u)]||[])
 return notices(db,u).filter(x=>{
  if(hidden.has(x.seq))return false
  hidden.add(x.seq)
  return true
 })
}
function notices(db,u){
 if(u.startsWith('P:'))return familyInbox(db,u)
 const scope=teachingScope(db,u), seen=db.seen?.[reader(db,u)]||0
 if(!db.events.length)return []
 const pupil=db.students.find(s=>s.id===u), result=[]
 const students=pupil?null:new Map(db.students.map(s=>[s.id,s]))
 for(const x of db.events){
  if(result.length===60)break
  if(!x.seq)continue
  const k=x.kind, student=students?.get(x.s)
  let show=false
  if(u!=='T'&&(k==='financeDue'||k==='officePolicy'))continue
  if(['F','A'].includes(u)&&['pay','discount','installment','cancelPayment','expense','reverseExpense'].includes(k)&&office(db,u)?.fees===0)continue
  if(u==='T')show=k==='financeDue'||x.role!=='T'&&['complaint','guardian','linkFamily','approveFamily','denyFamily','account','add','edit','assign','askPause','close','lesson','task','exam'].includes(k)
  else if(u==='F'){
   show=k==='instructor'?x.member===scope.owner:
    scope.resource(x)&&x.role!=='F'&&!['guardian','assistant','assign','start','code'].includes(k)&&(!['pay','discount','installment','cancelPayment','expense','reverseExpense'].includes(k)||!['expense','reverseExpense'].includes(k)&&scope.lead.billing)
  }else if(u==='A'){
   const right=({submit:'grade',upload:'grade',askPause:'monitor'})[k]||k
   show=['approveFamily','denyFamily'].includes(k)?x.forHelper===db.operator?.id&&scope.resource(x):k==='assign'?x.member===db.operator?.id&&x.owner===scope.owner:
    k==='assistant'?x.member===db.operator?.id:
    scope.resource(x)&&x.role!=='A'&&allowed(db,right)
  }else if(pupil&&x.g===pupil.g&&(!x.recipients||x.recipients.includes(u))){
   show=x.s?x.s===u&&(k!=='grade'||published(x,pupil))&&['grade','markTask','permit','slot','cancel','submit','upload','edit'].includes(k):
    ['lesson','exam','task','close','slot','cancel'].includes(k)
  }
  if(!show)continue
  const label=k==='assign'&&u==='T'?'تعديل تكليف مساعد':k==='account'?'إنشاء حساب طالب':x.label
  const title=[pupil?roster(db).find(t=>t.id===x.owner)?.subject:x.actor,
   pupil?null:student?.name,label].filter(Boolean).join(' · ')
  result.push({seq:x.seq,at:x.at,title,unread:isUnread(db,reader(db,u),x.seq,seen),g:['assign','assistant','instructor'].includes(k)?undefined:x.g})
 }
 return result
}
export function markSeen(db,u,seq,one=false){
 const key=reader(db,u)
 check(inbox(db,u).some(x=>x.seq===seq))
 if(one){
  db.readItems??={}
  const rest=(db.readItems[key]||[]).filter(n=>Math.abs(n)!==seq)
  const unread=one==='unread'
  if(unread!==(seq>(db.seen?.[key]||0)))rest.unshift(unread?-seq:seq)
  db.readItems[key]=rest.slice(0,60)
  return
 }
 if(db.readItems)db.readItems[key]=(db.readItems[key]||[]).filter(n=>Math.abs(n)>seq)
 db.seen??={}
 db.seen[key]=Math.max(db.seen[key]||0,seq)
}

// Same deadline and grading rules as the scheduled PostgreSQL finalizer.
function* activeAttempts(db){
 const exams=new Map(db.exams.map(e=>[e.id,e]))
 for(const p of db.students)for(const [id,a] of Object.entries(p.work||{})){
  const e=exams.get(id)
  if(!e||a.end)continue
  const deadline=a.start+60000*e.minutes
  yield {p,id,a,e,deadline}
 }
}
export function nextDeadline(db){
 let next=Infinity
 for(const {deadline} of activeAttempts(db))next=Math.min(next,deadline)
 return next
}
export function finishDue(db,now=Date.now()){
 let count=0
 for(const {p,id,a,e,deadline} of activeAttempts(db)){
  if(now<deadline)continue
  const answers=e.q.map((q,i)=>a.draft?.[i]??(q.options.length?null:''))
  const score=e.q.filter((q,i)=>q.options.length&&answers[i]===q.key).length
  Object.assign(a,{answers,score,auto:true,end:deadline,pending:e.q.some(q=>!q.options.length)})
  delete a.draft
  db.events.unshift({seq:db.sequence=(db.sequence||0)+1,actor:'الطالب',role:'S',owner:e.owner||'F',s:p.id,g:e.g,kind:'submit',at:deadline,label:'تسليم تلقائي · '+e.title})
  for(const role of ['T','F','A'])if(db.channels)delete db.channels[id+p.id+role]
  count++
 }
 return count
}

export function learningReport(db,s){
 const attempts=db.exams.filter(e=>audience(e,s)&&published(e,s)&&s.work?.[e.id]?.end).map(e=>{
  const a=s.work[e.id]
  return {title:e.title,subject:e.subject,at:a.end,pending:!!a.pending,score:a.pending?null:a.score,total:e.q.length,feedback:a.feedback||'',auto:!!a.auto}
 }).sort((a,b)=>b.at-a.at)
 const tasks=(db.tasks||[]).filter(t=>audience(t,s)).map(t=>{
  const sub=s.submissions?.[t.id]
  return {title:t.title,deadline:t.deadline,submitted:!!sub,text:t.text,at:sub?.at,score:sub?.score,comment:sub?.comment}
 }).sort((a,b)=>b.deadline-a.deadline)
 const classes=(db.groups||[]).filter(c=>c.members?.includes(s.id))
 const days=Object.entries(s.days||{}).filter(([,v])=>v).map(([k,status])=>{
  const [a,d]=k.split(':')
  return {date:d||a,status,group:d?classes.find(c=>c.id===a)?.name||'مجموعة سابقة':'عام'}
 }).sort((a,b)=>b.date.localeCompare(a.date))
 const month=day().slice(0,7),fees=s.fees||{}
 const charges=[null,...classes].map(c=>{
  const key=c?c.id+':'+month:month,fee=fees['due:'+key]??c?.fee??s.fee??0,cut=fees['discount:'+key]||0,paid=fees[key]||0
  return {title:c?.name||'اشتراك عام',fee,paid,cut,left:fee-cut-paid}
 }).filter(c=>c.fee||c.paid)
 const slots=(db.slots||[]).filter(x=>audience(x,s)&&(!x.target||x.target===s.id)&&x.when.slice(0,10)>=day()).map(({title,when,place})=>({title,when,place})).sort((a,b)=>a.when.localeCompare(b.when))
 const openExams=db.exams.filter(e=>audience(e,s)&&!s.work?.[e.id]?.end).map(e=>({title:e.title,minutes:e.minutes,status:e.closed?'مغلق':s.work?.[e.id]?'بدأ الحل':'متاح'}))
 return {id:s.id,name:s.name,g:s.g,days,attempts,tasks,charges,slots,openExams,readings:s.readings||[]}
}
export function insights(report,now=Date.now()){
 const marks=report.attempts.filter(x=>!x.pending&&x.total).map(x=>({...x,pct:Math.round(x.score*100/x.total)}))
 const avg=xs=>xs.length?Math.round(xs.reduce((v,x)=>v+x.pct,0)/xs.length):null
 const recent=marks.slice(0,3),prior=marks.slice(3,6)
 const change=prior.length===3?avg(recent)-avg(prior):null
 const missed=report.tasks.filter(x=>!x.submitted&&x.deadline<now)
 const next=report.tasks.filter(x=>!x.submitted&&x.deadline>=now).at(-1)
 const absent=report.days.filter(x=>x.status==='غائب').length
 const weak=recent.filter(x=>x.pct<70).sort((a,b)=>a.pct-b.pct)[0]
 const tips=[]
 if(next)tips.push('ابدأ بالواجب الأقرب موعدًا · '+next.title)
 if(missed.length)tips.push('راجع مع المدرس '+missed.length+' من الواجبات التي انتهى موعدها دون تسليم.')
 if(weak)tips.push('راجع أسئلة «'+weak.title+'» ثم جرّب تدريبًا آخر. النتيجة '+weak.pct+'٪.')
 if(report.days.slice(0,5).filter(x=>x.status==='غائب').length>=2)tips.push('تكرر الغياب في آخر خمس حصص مسجّلة. اطلب خطة لتعويض ما فات.')
 return {mean:avg(marks),change,missed:missed.length,absent,tips}
}
export function guardianView(db,u){
 const guardian=db.guardians.find(x=>'P:'+x.id===u)
 return {guardian:true,name:guardian.name,children:db.students.filter(s=>!s.disabled&&guardian.children.includes(s.id)).map(s=>learningReport(db,s)),inbox:inbox(db,u)}
}
function familyInbox(db,u){
 const guardian=db.guardians?.find(x=>'P:'+x.id===u&&!x.disabled)
 if(!guardian)return []
 const children=db.students.filter(s=>!s.disabled&&guardian.children.includes(s.id))
 const out=[]
 for(const x of db.events){
  if(!x.seq||!['grade','markTask','submit','upload','roll','task','lesson','exam','slot','cancel','close','pay','installment','discount','cancelPayment'].includes(x.kind))continue
  const linked=children.filter(s=>(!x.recipients||x.recipients.includes(s.id))&&(x.kind!=='grade'||published(x,s))&&(x.s?s.id===x.s:s.g===x.g))
  if(!linked.length)continue
  out.push({seq:x.seq,at:x.at,unread:isUnread(db,u,x.seq,db.seen?.[u]||0),title:linked.map(s=>s.name).join('، ')+' · '+x.label})
  if(out.length===60)break
 }
 return out
}

export function canLink(db,teacherId,s){
 const lead=roster(db).find(x=>x.id===teacherId&&x.active)
 if(!s||s.disabled||!lead?.levels.includes(s.g))return false
 const memberships=(db.groups||[]).filter(x=>x.g===s.g&&x.members.includes(s.id))
 if(memberships.length)return memberships.some(x=>x.owner===teacherId)
 if(s.enrolledBy)return s.enrolledBy===teacherId
 return roster(db).filter(x=>x.active&&x.levels.includes(s.g)).length===1
}
function familyLink(db,user,b,scope,p,now,id){
 const requests=db.familyRequests??=[]
 const deciding=['approveFamily','denyFamily'].includes(b.op)
 const request=deciding&&requests.find(x=>x.id===b.request&&x.status==='waiting')
 if(deciding){
  check(user==='F'&&request&&request.lead===scope.owner&&request.student===p?.id,'الطلب غير متاح')
  if(b.op==='denyFamily'){request.status='denied';return}
  const helper=db.assistants?.find(a=>a.id===request.helper&&!a.disabled)
  check(helper&&linksOf(helper).some(l=>l.lead===scope.owner&&l.levels.includes(p.g)&&l.limit.includes(p.g)),'انتهى تكليف المساعد')
 }
 check((user==='F'||user==='A')&&p?.g===b.g&&canLink(db,scope.owner,p),'الطالب غير مسند لك')
 const a=db.guardians?.find(x=>!x.disabled&&(deciding?x.id===request.guardian:x.username===cleanName(b.parentLogin)))
 check(a,'راجع اسم دخول ولي الأمر مع الإدارة')
 check(!a.children.includes(p.id),'الطالب مرتبط بالفعل')
 if(user==='A'){
  check(b.op==='linkFamily'&&db.operator?.id,'يلزم مساعد مكلّف')
  check(!requests.some(x=>x.status==='waiting'&&x.lead===scope.owner&&x.student===p.id&&x.guardian===a.id),'يوجد طلب قيد المراجعة')
  requests.unshift({id:id(),student:p.id,g:p.g,lead:scope.owner,guardian:a.id,helper:db.operator.id,at:now,status:'waiting'})
  return
 }
 a.children.push(p.id)
 for(const r of requests)if(r.student===p.id&&r.guardian===a.id&&r.status==='waiting')r.status=r===request?'approved':'linked'
}
function familyAccess(db,u,scope){
 if(!['F','A'].includes(u))return {}
 const teacher=u==='F'
 const ids=db.students.filter(x=>scope.grade(x)&&canLink(db,scope.owner,x)).map(x=>x.id)
 const requests=(db.familyRequests||[]).filter(r=>r.lead===scope.owner&&ids.includes(r.student)&&(teacher?r.status==='waiting':r.helper===db.operator?.id)).map(r=>{
 const a=db.guardians?.find(x=>x.id===r.guardian)
 return {id:r.id,student:r.student,g:r.g,at:r.at,status:r.status,login:a?.username,name:teacher?a?.name:undefined,helper:db.assistants?.find(x=>x.id===r.helper)?.username}
 })
 return {linkable:ids,requests}
}
export function riskSignals(report){
 const reasons=[]
 const scores=report.attempts.filter(a=>!a.pending&&a.total).slice(0,3)
 if(scores.length>=2&&scores.reduce((s,a)=>s+a.score/a.total,0)/scores.length<0.5)reasons.push('متوسط آخر الاختبارات أقل من ٥٠٪')
 if(report.days.slice(0,5).filter(d=>d.status==='غائب').length>=2)reasons.push('غياب مرتين أو أكثر من آخر ٥ حصص')
 if(report.tasks.filter(t=>t.deadline&&t.deadline<Date.now()).slice(0,5).filter(t=>!t.submitted).length>=2)reasons.push('واجبان متأخران على الأقل من آخر ٥ واجبات')
 return reasons
}

// Beta(1,1) posterior mean with discounted older evidence, used only for ordering.
export function reviewPriorities(exams,student,resolveLesson){
 const groups=new Map()
 for(const e of exams){
  const a=student.work?.[e.id],n=e.q?.length
  if(!audience(e,student)||!a?.end||a.pending||!n||!Number.isFinite(a.score)||a.score<0||a.score>n)continue
  const match=resolveLesson(e)
  if(!match||!audience(match,student)||(match.owner||'F')!==(e.owner||'F'))continue
  if(!groups.has(match.id))groups.set(match.id,[])
  groups.get(match.id).push({e,match,at:a.end,score:a.score,n})
 }
 const picks=[]
 for(const attempts of groups.values()){
  attempts.sort((a,b)=>b.at-a.at)
  const latest=attempts[0]
  if(latest.score/latest.n>=.7)continue
  let misses=1,total=2
  attempts.slice(0,5).forEach(({score,n},i)=>{
   const weight=0.5**i
   misses+=(n-score)*weight
   total+=n*weight
  })
  picks.push({...latest,priority:misses/total})
 }
 return picks.sort((a,b)=>b.priority-a.priority||b.at-a.at).slice(0,3)
}
