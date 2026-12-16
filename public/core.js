export const grades=['الابتدائي','الإعدادي','الثانوي'].flatMap((s,i)=>['الأول','الثاني','الثالث','الرابع','الخامس','السادس'].slice(0,i?3:6).map(x=>x+' '+s))
export const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'})
export const empty=()=>({students:[],exams:[],lessons:[],events:[],slots:[],permissions:[]})
export function check(ok,msg='راجع البيانات المدخلة'){if(!ok)throw Error(msg)}
const str=(s,n=150)=>{check(typeof s==='string'&&s.trim()&&s.length<=n);return s.trim()}
export function cleanName(name){return String(name||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()}
export function act(db,user,b){
 db.slots??=[];db.tasks??=[];
 const username=(v,except)=>{let key=cleanName(v);check(/^[\p{L}\p{N}_. -]{3,48}$/u.test(key),'اسم المستخدم من ٣ إلى ٤٨ حرفًا أو رقمًا');check(![cleanName(db.admin||'Moustafa Fathalla'),'admin','assistant','fathalla omar',db.assistantName].includes(key)&&!(db.assistants||[]).some(x=>x.username===key)&&!db.students.some(s=>s.id!==except&&s.username===key),'اسم المستخدم محجوز');return key}
 db.permissions??=[]
 const assistant=user==='A',t=user==='T'||user==='F'||assistant,id=()=>crypto.randomUUID(),now=Date.now(),g=b.g
 const p=db.students.find(s=>s.id===(t?b.id:user)),e=db.exams.find(x=>x.id===b.exam)
 const log=(label,s=p)=>db.events.unshift({actor:user==='A'?'المساعد '+(db.operator?.username||''):user==='T'?'الأدمن':user==='F'?'المعلم':'الطالب',kind:b.op,at:now,label,s:s?.id,g:s?.g??g})
 if(assistant)check(allowed(db,b.op),'ليست لديك صلاحية لهذه العملية')
 check(t||p,'غير مصرح')
 if(b.op==='askPause'||b.op==='permit'){
 check(e&&p&&e.g===p.g&&!e.closed&&!p.work[e.id]?.end)
 p.exceptions??={}
 if(b.op==='askPause'){check(!t&&p.exceptions[e.id]!=='yes');p.exceptions[e.id]='waiting';log('طلب إعفاء من الكاميرا · '+e.title)}
 else{check(t&&p.exceptions[e.id]==='waiting');p.exceptions[e.id]=b.accept?'yes':'no';log((b.accept?'وافق على ':'رفض ')+'إعفاء الكاميرا · '+e.title)}
 return
 }
 if(b.op==='upload'){
 let task=db.tasks.find(x=>x.id===b.task)
 check(!t&&task?.g===p.g&&task.deadline>=now&&b.pdfServer,'انتهت المهلة أو الملف غير موجود')
 p.submissions??={}
 check(!p.submissions[task.id],'تم التسليم بالفعل')
 p.submissions[task.id]={pdf:b.pdfServer,at:now};log('سلّم واجب '+task.title);return
 }
 if(['start','submit','draft'].includes(b.op)){
 check(!t&&e&&e.g===p.g&&!e.closed,'الامتحان غير متاح')
 let a=p.work[e.id]
 if(b.op==='start'){if(!a){p.work[e.id]={start:now};log('بدأ '+e.title)}return}
 check(a&&!a.end&&now<=a.start+e.minutes*60000,'انتهى الوقت أو تم التسليم')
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
 switch(b.op){
 case 'task':{
 check(Number.isSafeInteger(b.deadline)&&b.deadline>now,'اختر موعدًا مستقبليًا')
 db.tasks.unshift({id:id(),g,title:str(b.title),text:str(b.text,4000),pdf:b.pdfServer||'',deadline:b.deadline})
 log('نشر واجب '+b.title,null);break}
 case 'account':{
 const key=username(b.username)
 const s={id:id(),g,name:str(b.name,70),username:key,hash:b.hashServer,days:{},work:{},note:'',fees:{},fee:b.fee}
 check(Number.isInteger(s.fee)&&s.fee>=0&&s.fee<=100000)
 check(db.students.filter(x=>x.g===g).length<50,'الصف مكتمل')
 db.students.push(s);log('إنشاء حساب',s);break}
 case 'assistant':
 check(['T','F'].includes(user)&&Array.isArray(b.permissions)&&b.permissions.every(x=>Object.hasOwn(permissions,x)))
 if(b.member!==undefined){
 db.assistants??=[]
 let member=db.assistants.find(x=>x.id===b.member)
 if(!member){
 check(!b.member&&b.rotate&&b.hashServer,'اختر حسابًا أو أنشئ حسابًا جديدًا')
 let key=username(b.username)
 member={id:id(),username:key};db.assistants.push(member)
 }
 member.permissions=[...new Set(b.permissions)]
 if(b.disable||b.rotate){member.revoked=now+28800000;member.disabled=!!b.disable;member.hash=b.disable?null:b.hashServer}
 log('تحديث حساب المساعد · '+member.username,null);break
 }
 db.permissions=b.permissions
 if(b.rotate&&b.username&&cleanName(b.username)!==(db.assistantName||'assistant'))db.assistantName=username(b.username)
 if(b.disable)delete db.assistantHash
 else if(b.hashServer)db.assistantHash=b.hashServer
 log('تحديث صلاحيات المساعد',null);break
 case 'slot':{
 const when=str(b.when,16)
 check(/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(when)&&Number.isFinite(Date.parse(when))&&Number.isInteger(b.duration)&&b.duration>=5&&b.duration<=360)
 check(!b.target||db.students.some(s=>s.g===g&&s.id===b.target))
 const repeat=b.repeat??1
 check(Number.isInteger(repeat)&&repeat>=1&&repeat<=40)
 for(let k=0;k<repeat;k++){
 const n=Date.parse(when+'Z')+604800000*k
 check(!db.slots.some(x=>Date.parse(x.when+'Z')<n+b.duration*60000&&Date.parse(x.when+'Z')+x.duration*60000>n),'يوجد موعد آخر للمعلم في هذا الوقت')
 db.slots.push({id:id(),title:str(b.title),g,when:new Date(n).toISOString().slice(0,16),duration:b.duration,target:b.target||'',place:b.place?str(b.place):''})
 }
 log('إضافة موعد '+b.title,b.target?db.students.find(s=>s.id===b.target):null);break}
 case 'cancel':{
 let i=db.slots.findIndex(x=>x.id===b.slot&&x.g===g);check(i>=0)
 let [slot]=db.slots.splice(i,1);log('إلغاء موعد '+slot.title,null);break}
 case 'add':check(Array.isArray(b.names)&&b.names.length&&db.students.filter(x=>x.g===g).length+b.names.length<=50,'الحد الأقصى ٥٠ طالبًا في الصف')
 for(let name of b.names){let s={name:str(name,70),id:id(),g,fee:b.fee,days:{},fees:{},work:{},note:''};check(Number.isInteger(s.fee)&&s.fee>=0&&s.fee<=100000);db.students.push(s);log('انضم للصف',s)}break
 case 'lesson':check(!b.url||/^https:\/\/[^\s]+$/i.test(str(b.url,1200)));db.lessons.unshift({review:!!b.review,url:b.url||'',pdf:b.pdfServer||'',id:id(),g,title:str(b.title),text:str(b.text,6000),at:now});log('نشر درس '+b.title,null);break
 case 'exam':check(Array.isArray(b.q)&&b.q.length&&b.q.length<=50&&Number.isInteger(b.minutes)&&b.minutes>0&&b.minutes<=240)
 let q=b.q.map(x=>{check(Array.isArray(x.options)&&[0,4].includes(x.options.length));if(x.options.length)check(Number.isInteger(x.key)&&x.options[x.key]);return {text:str(x.text,600),options:x.options.map(v=>str(v,250)),key:x.key}})
 check(!b.lesson||db.lessons.some(l=>l.id===b.lesson&&l.g===g));db.exams.unshift({lesson:b.lesson||'',final:!b.lesson,g,q,title:str(b.title),id:id(),minutes:b.minutes,at:now});log('نشر امتحان '+b.title,null);break
 case 'close':check(e&&e.g===g);e.closed=!e.closed;log((e.closed?'أغلق ':'فتح ')+e.title,null);break
 case 'roll':check(/^20\d\d-\d\d-\d\d$/.test(b.date)&&b.date<=day()&&new Date(b.date).toISOString().startsWith(b.date))
 for(let s of db.students.filter(x=>x.g===g)){let v=b.values[s.id];if(v===undefined||s.days[b.date]===v)continue;check(['حاضر','غائب','بعذر',''].includes(v));s.days[b.date]=v;log((v||'إلغاء التسجيل')+' · '+b.date,s)}break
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
 else if(b.op==='pay'){check(/^20\d\d-(0[1-9]|1[012])$/.test(b.month)&&Number.isInteger(b.amount)&&b.amount>=0&&b.amount<=p.fee);p.fees[b.month]=b.amount;log('المدفوع '+b.amount+' ج.م · '+b.month)}
 else if(b.op==='note'){p.note=str(b.note,1500);log('تحديث الملاحظات')}
 else if(b.op==='grade'){let a=p.work[e.id];check(a?.end&&typeof b.feedback==='string'&&b.feedback.length<=800);a.score=e.q.reduce((n,q,i)=>n+Number(q.options.length?q.key===a.answers[i]:b.correct.includes(i)),0);a.correct=b.correct;a.pending=false;a.feedback=b.feedback;log('تصحيح '+e.title)}
 else if(b.op==='code'){p.username=username(b.username||p.username||'student-'+p.id.slice(0,8),p.id);p.hash=b.hash;log('إصدار رمز دخول')}
 else check(false)
 }
}
export const permissions={monitor:'مراقبة الامتحان والبت في طلبات الكاميرا',roll:'تسجيل الحضور',slot:'إدارة المواعيد',lesson:'نشر الدروس والمراجعات',grade:'إدارة الامتحانات والتصحيح',pay:'عرض وتسجيل الشهرية',note:'ملاحظات الطلاب'}
export function allowed(db,op){return (db.operator?.permissions??db.permissions)?.includes(({task:'grade',markTask:'grade',permit:'monitor',cancel:'slot',exam:'grade',close:'grade'})[op]||op)}
export function view(db,u){
 const teacher=u==='T'||u==='F',assistant=u==='A',staff=teacher||assistant
 const can=op=>teacher||assistant&&allowed(db,op)
 let students=db.students.filter(s=>staff||s.id===u).map(({hash,revoked,encrypted,...s})=>{
 if(!can('note'))delete s.note
 if(!can('pay')){delete s.fees;delete s.fee}
 if(assistant&&!can('grade')){s.work=can('monitor')?Object.fromEntries(Object.entries(s.work).map(([k,v])=>[k,{start:v.start,end:v.end}])):{};delete s.submissions}
 if(!staff)delete s.days
 return s})
 check(staff||students.length,'انتهت الجلسة')
 let match=x=>staff||x.g===students[0].g
 let events=staff?db.events.filter(x=>teacher||x.kind&&allowed(db,x.kind)).slice(0,2000):[]
 return {members:teacher?(db.assistants||[]).map(({id,username,permissions,disabled})=>({id,username,permissions,disabled})):[],facultyActive:teacher&&!!db.facultyHash,hasMonitor:(db.assistants||[]).some(x=>!x.disabled&&x.permissions.includes('monitor'))||!!db.assistantHash&&canMonitor(db),isAdmin:u==='T',faculty:u==='F',teacher,assistant,admin:db.admin||'Moustafa Fathalla',assistantName:teacher||assistant?db.operator?.username||db.assistantName||'assistant':undefined,tasks:assistant&&!can('grade')?[]:(db.tasks||[]).filter(match),permissions:staff?db.operator?.permissions||db.permissions||[]:[],assistantActive:teacher&&!!db.assistantHash,students,events,
 slots:(db.slots||[]).filter(x=>match(x)&&(staff||!x.target||x.target===u)),
 lessons:db.lessons.filter(match),exams:assistant&&!can('grade')&&!can('monitor')?[]:db.exams.filter(match).map(e=>assistant&&!can('grade')?{...e,q:[],count:e.q.length}:staff?e:{...e,q:students[0].work[e.id]?e.q.map(({key,...q})=>q):[],count:e.q.length})}
}
function canMonitor(db){return allowed(db,'monitor')}
