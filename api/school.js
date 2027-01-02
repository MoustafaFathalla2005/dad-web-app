import {acceptance} from './_acceptance.js'
import {examsFor,weekly} from './_bot.js'
import {inspectUpload,unavailable} from './_scan.js'
import {sessionSigner} from './_sessions.js'
import {protectedValue} from './_vault.js'
import {inAttempt} from '../public/features/study/study-access.js'
import {linkLead,milestones} from './_lifecycle.js'
import {linkChannel,routeMessages} from './_channels.js'
import {digest} from './_digest.js'
import {desk} from './_desk.js'
import {finance,track,reminders} from './_finance.js'
import {payroll} from './_payroll.js'
import {programs,overview} from './_programs.js'
import {preparePart,checkedMaterial} from './_books.js'
import {preview} from './_preview.js'
import {initMenu,localMenu,menuPatch,validIdentity} from './_menu.js'
import {initAdmissions,catalog,localAdmissions,requestData,teamAdmissions} from './_admissions.js'
import {community,changeCommunity,directory} from './_community.js'
import {promisify} from "node:util"
import {scrypt,randomBytes,createHash,createHmac,timingSafeEqual} from 'node:crypto'
import {office,canOpenMaterial,guardianView,audience,nextDeadline,finishDue,inbox,markSeen,dismissNotice,act,view,empty,allowed,cleanName,teachingScope,linksOf,roster} from '../public/core.js'
const derive=promisify(scrypt)
import {telegramAPI,flushTelegram} from './_telegram.js'
import {validPdf} from './_pdf.js'
import {lessonAudio,packAudio,readClip} from './_audio.js'
const env=process.env
export async function cloudRelay(b,update){
 if(local||env.VERCEL_ENV!=='production'||!env.BAYAN_TG_TOKEN)throw Error('Cloud unavailable')
 for(let retry=0;retry<4;retry++){
  const row=await read(),school=JSON.parse(row.body)
  if(update!==undefined){
   const recent=school.telegramUpdates||[]
   if(recent.includes(update))return {duplicate:true,out:[]}
   school.telegramUpdates=[...recent.slice(-127),update]
  }
  const result=routeMessages(school,b,pendingFor,vault)
  if(update===undefined&&!result.out.length)return result
  if(await write(row.v,JSON.stringify(school)))return result
 }
 throw Error('Busy')
}
async function alertTelegram(db,since){
 if(local||env.VERCEL_ENV!=='production'||!env.BAYAN_TG_TOKEN||!(db.sequence>since)||
    !db.routes?.some(x=>x.channel==='telegram'&&x.destination&&x.until>Date.now()))return
 const {waitUntil}=await import('@vercel/functions')
 waitUntil(flushTelegram(cloudRelay,telegramAPI(env.BAYAN_TG_TOKEN)).catch(()=>console.warn('Telegram delivery deferred')))
}
const strong=async (v,salt)=>Buffer.from(await derive(v,salt,32,{N:32768,maxmem:64*1024*1024})).toString('hex')
const hash=x=>createHash('sha256').update(x).digest('hex')
const token=()=>randomBytes(18).toString('base64url')
async function matches(value,stored){
 if(!stored)return false
 if(!stored.startsWith('scrypt:'))return same(hash(value),stored)
 const [,salt,digest]=stored.split(':')
 return timingSafeEqual(Buffer.from(await strong(value,salt)),Buffer.from(digest))
}
const mac=x=>createHmac('sha256',env.BAYAN_SECRET).update(x).digest('hex')
const vault=(id,value,decode=false)=>protectedValue(env.BAYAN_VAULT_KEY,id,value,decode)
const streams=new Map()
let local
export function useLocal(sql){local=sql;initMenu(sql);initAdmissions(sql);sql.exec("CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY, data TEXT NOT NULL)")}
export async function rpc(name,body){
 const r=await fetch('https://hwidjpkbzakjzbquavsd.supabase.co/rest/v1/rpc/bayan_'+name,{method:'POST',headers:{apikey:env.BAYAN_KEY,'x-bayan-db':env.BAYAN_DATABASE_SECRET,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)})
 if(!r.ok)throw Error('db')
 return r.json()
}
async function read(){return local?local.prepare('select * from school where id=1').get():rpc('read',{})}
async function write(v,data){return local?local.prepare('update school set body=?,v=v+1 where id=1 and v=?').run(data,v).changes:rpc('save',{version_in:v,data_in:data})}
// Only group student requests arriving BEFORE a read starts. Never cache a
// completed read, or share authentication decisions, cookies or mutable rows.
let pendingStudents
function studentRead(){
 if(!pendingStudents){
  pendingStudents=new Promise(resolve=>setTimeout(()=>{
   pendingStudents=undefined
   resolve(read())
  },8)).then(row=>{
   const db=row.body?JSON.parse(row.body):empty()
   return {v:row.v,db,next:nextDeadline(db)}
  })
 }
 return pendingStudents
}
// Publish a graded snapshot only after its versioned write succeeds.
async function gradeBatch(batch,now){
 const db=structuredClone(batch.db)
 finishDue(db,now)
 if(!await write(batch.v,JSON.stringify(db)))return null
 return {db,next:nextDeadline(db)}
}
const attempts=new Map()
let lastSweep=0
function same(a,b){
 if(typeof a!=='string'||typeof b!=='string')return false
 const left=Buffer.from(a),right=Buffer.from(b)
 return left.length===right.length&&timingSafeEqual(left,right)
}
function validOrigin(headers){
 if(headers.origin===undefined)return true
 try{
  const url=new URL(headers.origin)
  return (url.protocol==='https:'||local&&url.protocol==='http:')&&url.host===headers.host&&url.origin===headers.origin
 }catch{return false}
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 function send(data,status=200){
  if(status>=500&&!local)console.error(JSON.stringify({event:'bayan_service_failure',status}))
  res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))}
 try{

 if(!local&&env.VERCEL_ENV==='preview')return send({error:'المعاينة معزولة عن قاعدة البيانات الفعلية'},503)
 if(!local&&(!env.BAYAN_KEY||!env.BAYAN_DATABASE_SECRET||!env.BAYAN_SECRET||!env.BAYAN_TEACHER_HASH||!env.BAYAN_VAULT_KEY))return send({error:'إعدادات الخادم غير مكتملة'},503)
 if(req.method!=='POST'||req.headers['x-bayan']!=='1'||req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json'||!validOrigin(req.headers))return send({error:'طلب غير مسموح'},403)
 const b=req.body
 if(!b||JSON.stringify(b).length>4200000)return send({error:'حجم الطلب غير مناسب'},400)
 const localCatalog=()=>catalog(JSON.parse(local.prepare('select body from school where id=1').get()?.body||'{}'))
 const storeAdmissions=(action,p)=>local?localAdmissions(local,action,p,localCatalog):rpc('admissions',{action_in:action,p})
 const digestReport=async school=>digest(school,await storeAdmissions('count',{admin:true,levels:[]}),local?null:await rpc('watch',{}).catch(()=>null))
 if(b.op==='channelRelay'){
  if(b.action==='morning')return send({error:'غير متاح'},403)
  const key=req.headers['x-bayan-relay']
  if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key))return send({error:'غير متاح'},403)
  for(let retry=0;retry<3;retry++){
   const row=await read(),school=JSON.parse(row.body||'{}')
   if(!school.channelConfig?.secret||!timingSafeEqual(Buffer.from(hash(key)),Buffer.from(school.channelConfig.secret)))return send({error:'غير متاح'},403)
   const result=routeMessages(school,b,pendingFor,vault)
   if(!result.out.length||await write(row.v,JSON.stringify(school)))return send(result)
  }
  return send({error:'أعد المحاولة'},409)
 }
 if(b.op==='digest'){
  const key=req.headers['x-bayan-report']
  if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key))return send({error:'غير متاح'},403)
  const school=JSON.parse((await read()).body)
  if(!school.reportDigest||!timingSafeEqual(Buffer.from(hash(key)),Buffer.from(school.reportDigest)))return send({error:'غير متاح'},403)
  return send(await digestReport(school))
 }
 if(b.op==='catalog')return send({teachers:local?localCatalog():await rpc('catalog',{})})
 if(b.op==='requestSeat'){
  const ip=local?req.socket.remoteAddress:req.headers['x-vercel-forwarded-for']||'unknown'
  const data=requestData(b,ip,env.BAYAN_SECRET)
  if(!data)return send({error:'راجع الاسم ورقم الموبايل والصف والموافقة.'},400)
  const result=await storeAdmissions('request',data)
  if(result==='limited')return send({error:'طلبات كثيرة. حاول بعد ساعة أو تواصل مع الإدارة.'},429)
  if(result!=='ok')return send({error:'التسجيل غير متاح لهذا الصف حاليًا.'},400)
  return send({received:true})
 }
 if(b.op==='activateStudent'){
  const invalid=()=>send({error:'رابط غير صالح أو منتهي.'},400)
  if(typeof b.ticket!=='string'||!/^[-_a-zA-Z0-9]{24}$/.test(b.ticket))return invalid()
  const password=typeof b.password==='string'?b.password.trim():''
  if(password.length<12||password.length>128)return send({error:'اختر كلمة مرور من ١٢ إلى ١٢٨ حرفًا'},400)
  const row=await read(),school=JSON.parse(row?.body||'{}')
  const ticket=school.activationTickets?.find(t=>t.digest===hash(b.ticket)&&t.until>Date.now())
  const student=ticket&&school.students.find(s=>s.id===ticket.id&&!s.disabled&&hash(s.hash)===ticket.version)
  if(!student)return invalid()
  const salt=token()
  student.hash='scrypt:'+salt+':'+await strong(password,salt)
  student.revoked=Date.now()+28800000
  delete student.encrypted
  school.activationTickets=school.activationTickets.filter(t=>t.id!==student.id&&t.until>Date.now())
  school.routes=(school.routes||[]).filter(r=>r.principal!==student.id)
  if(!await write(row.v,JSON.stringify(school)))return send({error:'تغيرت البيانات، أعد المحاولة.'},409)
  return send({username:student.username})
 }
 if(b.op==='scanHealth'){
  try{await inspectUpload(Buffer.from('Bayan'));return send({ready:true})}
  catch{return send({ready:false},503)}
 }
 const scanError=e=>send({error:e.message===unavailable?unavailable:'لم يجتز المرفق فحص الحماية. راجع الملف واختر نسخة أخرى.'},e.message===unavailable?503:400)
 if(b.op==='directory'){
  const info=local?JSON.parse((await read())?.body||'{}').contacts:await rpc('contacts',{})
  return send({contacts:directory(info)})
 }
 const cookie=(value,age)=>res.setHeader('Set-Cookie','bayan='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(local?'':'; Secure'))
 // A fresh page binding accompanies the HttpOnly cookie. Same-tab reloads can resume it.
 const pageBinding=req.headers['x-bayan-page']
 if(typeof pageBinding!=='string'||!/^[a-f0-9]{64}$/.test(pageBinding))return send({login:true},401)
 const {issue:signed,valid:validSession}=sessionSigner(env,pageBinding)
 let [u,until,sig]=((req.headers.cookie||'').match(/(?:^|; *)bayan=([^;]+)/)?.[1]||'').split('.')
 const login=b.op==='login'
 if(login||['automation','reveal','password','mfaSetup','mfaConfirm','mfaOff','revokeAdmin'].includes(b.op)){
 const ip=(local?req.socket.remoteAddress:req.headers['x-vercel-forwarded-for']||'unknown')+':'+(login?cleanName(b.username).slice(0,48):'manager')
 const now=Date.now()
 if(now-lastSweep>60000){
  for(const [key,values] of attempts)if(values.at(-1)<=now-60000)attempts.delete(key)
  lastSweep=now
 }
 if(attempts.size>=10000&&!attempts.has(ip))return send({error:'حاول بعد دقيقة'},429)
 let a=(attempts.get(ip)||[]).filter(x=>now-x<60000)
 if(a.length>=15)return send({error:'حاول بعد دقيقة'},429)
 if(!local&&!await rpc('check_window',{bucket_in:mac('window:'+ip)})){
  res.setHeader('Retry-After','60')
  return send({error:'حاول بعد دقيقة'},429)
 }
 attempts.set(ip,[...a,now])
 }
 if(!login&&!validSession(u,until,sig))return send({login:true},401)
 if(b.op==='logout'){
 const confirmed=()=>{cookie('',0);return send({login:true})}
 for(let i=0;i<3;i++){
 const saved=await read(),school=JSON.parse(saved.body)
 const hasRoute=school.routes?.some(x=>x.principal===u&&x.until===Number(until))
 if(hasRoute)school.routes=school.routes.filter(x=>x.principal!==u||x.until!==Number(until))
 if(u==='T')endSession(school,Number(until))
 else if(!hasRoute&&!school.devices?.some(x=>x.binding===hash(pageBinding)))return confirmed()
 school.devices=(school.devices||[]).filter(x=>x.binding!==hash(pageBinding))
 if(await write(saved.v,JSON.stringify(school)))return confirmed()
 }
 return send({error:'تعذّر تأكيد الخروج. أعد المحاولة.'},409)
 }
 const principal=u
 for(let retry=0;retry<8;retry++){
 u=principal
 const targeted=!local&&b.op==='draft'&&/^[a-f0-9-]{36}$/.test(u)&&typeof b.exam==='string'
 const batch=login&&b.role==='S'&&!local?await studentRead():null
 if(!local&&b.op==='inbox'&&/^[a-f0-9-]{36}$/.test(u)){
  const part=await rpc('student_inbox',{student_in:u}).catch(()=>null)
  if(part){
   const source=JSON.parse(part.body),s=source.students[0]
   if(s?.id!==u||s.disabled||Number(until)<=s.revoked)return send({login:true},401)
   return send({inbox:inbox(source,u)})
  }
 }
 let row=batch?{v:batch.v}:targeted?await rpc('attempt',{student_in:u,exam_in:b.exam}):await read()
 if(!row)return send({error:'المحاولة غير متاحة'},400)
 let db=batch?batch.db:row.body?JSON.parse(row.body):empty(),code,activation,recipient,delivery
 const initialSequence=db.sequence||0
 let member,instructor,guardian
 if(!login&&u?.startsWith('P:')){
 guardian=db.guardians?.find(x=>x.id===u.slice(2))
 if(!guardian||guardian.disabled||!guardian.hash||Number(until)<=guardian.revoked)return send({login:true},401)
 }
 if(!login&&u?.startsWith('F:')){
 instructor=db.teachers?.find(x=>x.id===u.slice(2))
 if(!instructor||instructor.disabled||!instructor.hash||Number(until)<=instructor.revoked)return send({login:true},401)
 u='F'
 }
 if(!login&&u?.startsWith('A:')){
 member=db.assistants?.find(x=>x.id===u.slice(2))
 if(!member||member.disabled||!member.hash||Number(until)<=member.revoked)return send({login:true},401)
 u='A'
 }
 if(login){
 u=undefined
 const value=String(b.code).trim(),name=cleanName(b.username)
 if(name==='admin'&&value==='0000')return send({error:'بيانات العرض التجريبي لا تفتح جلسة حقيقية'},401)
 if(!name||value.length>128)return send({error:'راجع بيانات الدخول'},400)
 let h=hash(value)
 if(b.role==='D'){
  const person=db.privatePeople?.find(p=>p.username===name&&!p.disabled)
  if(!person||!await matches(value,person.hash))return send({error:'رمز الدخول غير صحيح'},401)
  u=person.id
 }
 else if(b.role==='T'&&name===cleanName(db.admin||'Moustafa Fathalla')){
 if(await verifyAdmin(db,value)){
 if(db.mfa&&!await verifyFactor(db,b.otp))return send({needsFactor:true,error:'أدخل رمزًا جديدًا من تطبيق المصادقة أو كود استرداد'},401)
 u='T'
 }
 }else if(b.role==='F'&&name==='fathalla omar'&&db.facultyHash&&(db.facultySalt?same(await strong(value,db.facultySalt),db.facultyHash):await matches(value,db.facultyHash)))u='F'
 else if(b.role==='F'){
 instructor=db.teachers?.find(x=>!x.disabled&&x.username===name)
 if(instructor&&await matches(value,instructor.hash))u='F'
 }
 else if(b.role==='A'&&name===(db.assistantName||'assistant')&&same(h,db.assistantHash))u='A'
 else if(b.role==='A'){
 member=db.assistants?.find(x=>!x.disabled&&x.username===name)
 if(member&&await matches(value,member.hash))u='A'
 }
 else if(b.role==='P'){
 guardian=db.guardians?.find(x=>!x.disabled&&x.username===name)
 if(guardian&&await matches(value,guardian.hash))u='P:'+guardian.id
 }
 else if(b.role==='S'){const learner=db.students.find(s=>!s.disabled&&s.username===name);if(learner&&await matches(value,learner.hash))u=learner.id}
 if(!u||b.role!==(u.startsWith('D:')?'D':guardian?'P':['T','F','A'].includes(u)?u:'S'))return send({error:'رمز الدخول غير صحيح'},401)
 }
 if(login&&b.preview!==undefined){
  if(u!=='T'||!['S','P','A'].includes(b.preview))return send({error:'للمسؤول فقط'},403)
  const x='V:'+b.preview+'.'+Math.max(Date.now()+28800000,(db.adminRevoked||0)+1)
  cookie(x+'.'+signed(x),28800)
  return send(preview(b.preview))
 }
 if(!login&&u?.startsWith('V:')){
  if(Number(until)<=db.adminRevoked||b.op!=='state'||!/^V:[SPA]$/.test(u))return send({login:true},401)
  return send(preview(u.slice(2)))
 }
 if(u==='T'&&!login&&(Number(until)<=db.adminRevoked||db.endedSessions?.includes(Number(until))))return send({login:true},401)
 if(u==='F'&&!instructor&&(db.primary?.disabled||!db.facultyHash||!login&&Number(until)<=db.facultyRevoked))return send({login:true},401)
 if(member){
 const links=linksOf(member)
 const active=roster(db).filter(x=>x.active)
 let link=links.find(x=>x.lead===b.context&&active.some(t=>t.id===x.lead))
 if(!link&&b.context&&b.op!=='state'&&!login)return send({error:'انتهى التكليف، حدّث الصفحة'},403)
 link??=links.find(x=>active.some(t=>t.id===x.lead))||{lead:'none',levels:[],limit:[],permissions:[]}
 Object.defineProperty(db,'operator',{value:{id:member.id,username:member.username,...link},enumerable:false})
 }
 if(instructor)Object.defineProperty(db,'instructor',{value:instructor,enumerable:false})
 const manager=u==='T'||u==='F'
 const scope=teachingScope(db,u)
 if(u==='A'&&member&&!b.context&&linksOf(member).length>1&&!['state','login'].includes(b.op))return send({error:'اختر المعلم أولًا'},403)
 if(u!=='T'&&['password','instructor','assistant','faculty'].includes(b.op))return send({error:'هذه العملية متاحة للأدمن فقط'},403)
 if(u!=='T'&&u!=='F'&&b.op==='assign')return send({error:'غير متاح'},403)
 let student=db.students.find(s=>s.id===u)
 if(u==='A'&&!member&&(!db.assistantHash||!login&&Number(until)<=db.assistantRevoked))return send({login:true},401)
 const independent=u?.startsWith('D:')
 if(independent){
  const person=db.privatePeople?.find(p=>p.id===u)
  if(!person?.hash||person.disabled||!login&&Number(until)<=person.revoked)return send({login:true},401)
  if(login||b.op==='state'){
   if(login){
    const session=u+'.'+Math.max(Date.now()+28800000,(person.revoked||0)+1)
    cookie(session+'.'+signed(session),28800)
   }
   return send({independent:true,levels:[],students:[],name:person.name})
  }
  if(b.op!=='program')return send({error:'حساب مخصص للدورات فقط'},403)
 }
 if(b.op==='automation'){
  if(u!=='T')return send({error:'للأدمن فقط'},403)
  if(b.action==='preview')return send({...await digestReport(db),connected:!!db.reportDigest,telegram:db.channelConfig?.telegram,whatsapp:db.channelConfig?.whatsapp})
  if(!['relay','stopRelay','rotate','disable'].includes(b.action)||typeof b.old!=='string'||!await verifyAdmin(db,b.old)||db.mfa&&!await verifyFactor(db,b.otp))return send({error:'راجع بيانات التأكيد'},400)
  if(['relay','stopRelay'].includes(b.action)){
   if(b.action==='stopRelay'){delete db.channelConfig;db.routes=[]}
   else{
    if(!b.telegram&&!b.whatsapp||b.telegram&&!/^[a-zA-Z0-9_]{2,29}bot$/i.test(b.telegram)||b.whatsapp&&!/^[1-9]\d{7,14}$/.test(b.whatsapp))return send({error:'راجع اسم البوت أو الرقم الدولي'},400)
    const key=randomBytes(32).toString('hex')
    db.routes=(db.routes||[]).filter(x=>b[x.channel]&&b[x.channel]===db.channelConfig?.[x.channel])
    db.channelConfig={telegram:b.telegram||'',whatsapp:b.whatsapp||'',secret:hash(key)}
    auditAdmin(db,'تهيئة قنوات التنبيهات',req)
    if(!await write(row.v,JSON.stringify(db)))continue
    return send({relay:key})
   }
   auditAdmin(db,'إيقاف قنوات التنبيهات',req)
   if(!await write(row.v,JSON.stringify(db)))continue
   return send({relay:null})
  }
  const key=b.action==='rotate'?randomBytes(32).toString('hex'):null
  if(key)db.reportDigest=hash(key)
  else delete db.reportDigest
  auditAdmin(db,key?'إنشاء مفتاح التقرير':'إيقاف مفتاح التقرير',req)
  if(!await write(row.v,JSON.stringify(db)))continue
  return send({key})
 }
 if(b.op==='finance'){
  if(u!=='T')return send({error:'للأدمن فقط'},403)
  let result
  try{result=finance(db,u,b)}catch(e){return send({error:/^[ء-ي]/.test(e.message)?e.message:'تعذّرت مراجعة البيانات'},400)}
  if(b.action!=='dashboard'&&!await write(row.v,JSON.stringify(db)))continue
  return send(result)
 }
 if(b.op==='payroll'){
  if(u!=='T')return send({error:'للأدمن فقط'},403)
  let report
  try{track(db,u,b);report=payroll(db,u,b)}catch(e){return send({error:/^[ء-ي]/.test(e.message)?e.message:'راجع البيانات'},400)}
  if(b.action!=='report'&&!await write(row.v,JSON.stringify(db)))continue
  return send(report)
 }
 if(b.op==='program'){
  if(!independent&&!manager&&!member)return send({error:'غير متاح'},403)
  const actor=independent||u==='T'?u:member?'A:'+member.id:'F:'+scope.owner
  const io={mac,issue:async()=>{const code=token(),salt=token();return {code,hash:'scrypt:'+salt+':'+await strong(code,salt)}},
   store:(id,data)=>local?local.prepare('insert into files values(?,?)').run(id,data):rpc('file_add',{file_id:id,file_data:data}),
   read:id=>local?local.prepare('select data from files where id=?').get(id)?.data:rpc('file_read',{file_id:id})}
  let result
  try{track(db,actor,b);result=await programs(db,actor,b,io)}catch(e){return send({error:/^[ء-ي]/.test(e.message)?e.message:'راجع البيانات المدخلة'},400)}
  if(result.part)return send(result.part)
  if(b.action==='file')return send({data:result.data})
  if(!result.read&&!await write(row.v,JSON.stringify(db)))continue
  return send({...overview(db,actor),...result})
 }
 if(!guardian&&!manager&&u!=='A'&&(!student||student.disabled||!login&&Number(until)<=student.revoked))return send({login:true},401)
 if(b.op==='channels'){
  let result
  try{result=linkChannel(db,b,principal,scope.owner,until)}catch{return send({error:'القناة غير متاحة'},400)}
  if(b.action!=='list'&&!await write(row.v,JSON.stringify(db)))continue
  return send(result)
 }
 if(b.op==='desk'){
  let result
  try{result=desk(db,u,b)}catch{return send({error:'راجع الصلاحية والموعد وتأكد من عدم تكرار الطلب'},400)}
  if(b.action!=='list'&&!await write(row.v,JSON.stringify(db)))continue
  return send(result)
 }
 if(b.op==='materialPart'){
  if(u!=='T')return send({error:'للأدمن فقط'},403)
  let part
  try{part=preparePart(b,mac)}catch(e){return send({error:e.message},400)}
  try{await inspectUpload(Buffer.from(b.data,'base64'))}catch(e){return scanError(e)}
  if(local)local.prepare('insert into files values(?,?)').run(part.id,b.data)
  else await rpc('file_add',{file_id:part.id,file_data:b.data})
  return send(part)
 }
 if(b.op==='resource'){
  if(u!=='T')return send({error:'للأدمن فقط'},403)
  delete b.verifiedFile
  if(b.file)try{b.verifiedFile=await checkedMaterial(b.file,mac,id=>local?local.prepare('select data from files where id=?').get(id)?.data:rpc('file_read',{file_id:id}))}catch(e){return scanError(e)}
 }
 if(b.op==='readMaterial'){
  const item=db.resources?.find(x=>x.id===b.item)
  if(!item?.file||!Number.isInteger(b.index)||!item.file.parts[b.index]||!canOpenMaterial(db,u,item))return send({error:'المادة غير متاحة'},403)
  const id=item.file.parts[b.index]
  const data=local?local.prepare('select data from files where id=?').get(id)?.data:await rpc('file_read',{file_id:id})
  return data?send({data}):send({error:'تعذر تحميل المادة'},404)
 }
 if(b.op==='myMenu'){
  let patch
  try{patch=menuPatch(b.patch)}catch{return send({error:'راجع إعدادات القائمة'},400)}
  const menu=local?localMenu(local,principal,patch):await rpc('menu',{account_in:principal,patch_in:patch})
  return send({menu})
 }
 if(b.op==='identity'){
  if(u!=='T')return send({error:'للأدمن فقط'},403)
  if(!validIdentity(b.identity))return send({error:'راجع اللون وصورة الشعار'},400)
  const {scheme,logo}=b.identity
  if(logo)try{await inspectUpload(Buffer.from(logo.slice(22),'base64'))}catch(e){return scanError(e)}
  db.contacts={...directory(db.contacts),identity:{scheme,logo}}
  if(!await write(row.v,JSON.stringify(db)))continue
  return send({contacts:db.contacts})
 }
 // A due exam needs a private copy for grading and optimistic writes.
 const nowDue=Date.now()
 if(batch&&!(nowDue<batch.next)){
  const graded=await (batch.grading??=gradeBatch(batch,nowDue))
  if(!graded||nowDue>=graded.next)continue
  db=graded.db
  row.v++
 }
 if(!targeted&&!batch&&['login','state','start','submit','inbox'].includes(b.op)&&finishDue(db,nowDue)){
 if(!await write(row.v,JSON.stringify(db)))continue
 row.v++
 }
 if(['pushKey','subscribe','unsubscribe'].includes(b.op)){
 if(b.op==='pushKey'){
 if(!db.pushKeys){
 const {generateVAPIDKeys}=await import('web-push')
 db.pushKeys=generateVAPIDKeys()
 if(!await write(row.v,JSON.stringify(db)))continue
 }
 return send({key:db.pushKeys.publicKey})
 }
 const sub=b.subscription
 if(!validPush(sub)||!db.pushKeys)return send({error:'الجهاز غير مدعوم أو الاشتراك غير صالح'},400)
 db.devices=(db.devices||[]).filter(x=>x.until>Date.now()&&x.subscription.endpoint!==sub.endpoint)
 if(b.op==='subscribe'){
 if(db.devices.filter(x=>x.principal===principal).length>=5)return send({error:'الحد الأقصى خمسة أجهزة للحساب'},400)
 db.devices.push({principal,binding:hash(pageBinding),context:scope.owner,until:Number(until),subscription:{endpoint:sub.endpoint,keys:{auth:sub.keys.auth,p256dh:sub.keys.p256dh}}})
 }
 if(!await write(row.v,JSON.stringify(db)))continue
 return send({ok:true})
 }
 if(u==='T'&&['state','inbox'].includes(b.op)&&reminders(db)){
  if(!await write(row.v,JSON.stringify(db)))continue
 }
 if(['inbox','seen','readOne','unreadOne','dismissNotice'].includes(b.op)){
 if(b.op!=='inbox'){
 try{if(b.op==='dismissNotice')dismissNotice(db,u,b.seq);else markSeen(db,u,b.seq,b.op==='unreadOne'?'unread':b.op==='readOne')}catch{return send({error:'حدّث الإشعارات'},400)}
 if(!await write(row.v,JSON.stringify(db)))continue
 }
 return send({inbox:inbox(db,u)})
 }
 if(['mfaSetup','mfaConfirm','mfaOff','revokeAdmin'].includes(b.op)){
 if(u!=='T')return send({error:'للأدمن فقط'},403)
 if(b.op==='mfaSetup'){
 if(db.mfa||!await verifyAdmin(db,b.old))return send({error:'راجع كلمة المرور أو حالة التحقق'},400)
 const {Secret,TOTP}=await import('otpauth')
 const {default:qr}=await import('qrcode')
 const secret=new Secret({size:20})
 const uri=new TOTP({issuer:'Bayan',label:'Admin',secret}).toString()
 const ticket=vault('setup:'+pageBinding,JSON.stringify({secret:secret.base32,expires:Date.now()+300000}))
 return send({image:await qr.toDataURL(uri,{width:240,margin:2}),ticket})
 }
 let recovery
 if(b.op==='mfaConfirm'){
 if(db.mfa)return send({error:'التحقق مفعّل بالفعل'},400)
 let pending
 try{pending=JSON.parse(vault('setup:'+pageBinding,b.ticket,true))}catch{return send({error:'ابدأ التفعيل من جديد'},400)}
 if(pending.expires<Date.now())return send({error:'انتهت مهلة التفعيل'},400)
 const last=await otpClock(pending.secret,String(b.otp||'').trim())
 if(last===null)return send({error:'راجع رمز التطبيق'},400)
 recovery=Array.from({length:8},()=>randomBytes(10).toString('hex'))
 db.mfa={secret:vault('admin-mfa',pending.secret),last,recovery:recovery.map(hash)}
 }else{
 if(!await verifyAdmin(db,b.old)||db.mfa&&!await verifyFactor(db,b.otp))return send({error:'راجع بيانات التأكيد أو استخدم رمزًا جديدًا'},400)
 if(b.op==='mfaOff')delete db.mfa
 }
 db.adminRevoked=Date.now()+28800000
 auditAdmin(db,({mfaConfirm:'تفعيل التحقق بخطوتين',mfaOff:'إيقاف التحقق بخطوتين',revokeAdmin:'إنهاء جلسات الإدارة'})[b.op],req)
 if(!await write(row.v,JSON.stringify(db)))continue
 cookie('',0)
 return send({login:true,recovery})
 }
 if(u==='T'&&b.op==='endSession'){
  if(!db.adminSessions?.some(x=>x.until===b.expires)||b.expires===Number(until))return send({error:'اختر جلسة أخرى'},400)
  endSession(db,b.expires)
  auditAdmin(db,'إنهاء جلسة أخرى',req)
  if(!await write(row.v,JSON.stringify(db)))continue
  return send({ok:true})
 }
 if(login&&u==='F'&&!instructor&&!db.facultySalt&&!db.facultyHash.startsWith('scrypt:')){
  const salt=token()
  db.facultyHash='scrypt:'+salt+':'+await strong(String(b.code).trim(),salt)
  if(!await write(row.v,JSON.stringify(db)))continue
  row.v++
 }
 let issued
 if(login&&u==='T'){
 reminders(db)
 auditAdmin(db,'تسجيل دخول',req)
 issued=Math.max(Date.now()+28800000,(db.adminRevoked||0)+1)
 db.adminSessions=(db.adminSessions||[]).filter(x=>x.until>Date.now()&&x.until>(db.adminRevoked||0))
 while(db.adminSessions.some(x=>x.until===issued)||db.endedSessions?.includes(issued))issued++
 db.adminSessions.unshift({until:issued,device:db.adminHistory[0].device,at:Date.now()})
 if(!await write(row.v,JSON.stringify(db)))continue
 }
 if(login){const revoked=guardian?.revoked??instructor?.revoked??member?.revoked??(u==='T'?db.adminRevoked:u==='F'?db.facultyRevoked:u==='A'?db.assistantRevoked:student?.revoked);let x=(instructor?'F:'+instructor.id:member?'A:'+member.id:u)+'.'+(issued||Math.max(Date.now()+28800000,(revoked||0)+1));cookie(x+'.'+signed(x),28800)}
 const referralFor=id=>mac('invite:'+id).slice(0,10).toUpperCase()
 if(b.op==='invite'&&student)return send({invite:referralFor(student.id)})
 if(b.op!=='discount')delete b.invite
 if(b.op==='discount'&&b.invite){
  if(u!=='T'||!db.students.some(s=>s.id===b.id&&!s.disabled&&referralFor(s.id)===String(b.invite).toUpperCase()))return send({error:'كود الدعوة لا يطابق الطالب صاحب الخصم'},400)
  b.invite=String(b.invite).toUpperCase()
 }
 if(b.op==='watch'&&u==='T')return send(local?{local:true}:await rpc('watch',{}))
 if(b.op==='passQR'&&student){
  const {default:qr}=await import('qrcode')
  const exp=Date.now()+120000
  return send({image:await qr.toDataURL('B1.'+exp+'.'+mac('attendance:'+student.id+':'+exp),{width:300,margin:4})})
 }
 if(b.op==='scanQR'&&manager){
  const [prefix,exp,sign]=String(b.ticket).split('.')
  const group=db.groups?.find(x=>x.id===b.group&&x.g===b.g&&(u==='T'||scope.resource(x)))
  const pupil=group&&prefix==='B1'&&Number(exp)>Date.now()&&Number(exp)<=Date.now()+120000&&db.students.find(s=>!s.disabled&&s.g===b.g&&group.members.includes(s.id)&&mac('attendance:'+s.id+':'+exp)===sign)
  return send({match:pupil?.id||null})
 }
 if(b.op==='admissionLink'){
  if(u!=='T')return send({error:'للإدارة فقط'},403)
  const requests=await storeAdmissions('list',{admin:true,levels:[]})
  if(!linkLead(db,requests,b))return send({error:'راجع تأكيد الحجز والصف والربط السابق ثم حدّث الطلبات.'},409)
  if(!await write(row.v,JSON.stringify(db)))continue
  return send({requests:requests.map(x=>({...x,progress:milestones(db,x)}))})
 }
 if(['admissions','admissionStatus'].includes(b.op)){
  const respond=(data,status)=>send(u==='T'&&data.requests?{...data,requests:data.requests.map(x=>({...x,progress:milestones(db,x)}))}:data,status)
  return await teamAdmissions(b,u,scope,storeAdmissions,respond)
 }
 if(b.op==='officeSettings'){
  if(office(db,u)?.settings!==2)return send({error:'تعديل الإعدادات غير متاح'},403)
  const current=directory(db.contacts)
  if(typeof b.headline!=='string'||!b.headline.trim()||b.headline.length>100)return send({error:'راجع العنوان'},400)
  db.contacts={...current,headline:b.headline.trim()}
  db.events.unshift({seq:db.sequence=(db.sequence||0)+1,role:u,kind:'officeSettings',actor:u==='A'?db.operator.username:scope.lead.name,label:'تعديل عنوان المنصة',at:Date.now()})
  if(!await write(row.v,JSON.stringify(db)))continue
  return send({...view(db,u),...community(db,u)})
 }
 if(['contacts','complaint','resolve'].includes(b.op)){
  try{changeCommunity(db,u,b)}catch(e){return send({error:e.message},400)}
  if(!await write(row.v,JSON.stringify(db)))continue
  await alertTelegram(db,initialSequence).catch(()=>{})
 if(db.devices?.length&&db.pushKeys&&db.sequence>initialSequence){
   const push=dispatchPush(db,initialSequence).catch(()=>{})
   if(!local)try{(await import('@vercel/functions')).waitUntil(push)}catch{}
  }
  return send({...community(db,u),...(guardian?guardianView(db,u):view(db,u)),serverNow:Date.now(),security:u==='T'?securityState(db,issued||until):undefined,localVideo:!!local})
 }
 if(guardian){
 if(!login&&b.op!=='state')return send({error:'حساب متابعة فقط'},403)
 return send({...guardianView(db,u),...community(db,u)})
 }
 if(['offer','answer','signal','endVideo','frame','watch','pulse'].includes(b.op)){
 const watcher=manager||u==='A'&&allowed(db,'monitor')
 const person=student||(watcher&&db.students.find(s=>s.id===b.id))
 const e=db.exams.find(x=>x.id===b.exam),attempt=person?.work?.[b.exam]
 if(!student&&(!scope.resource(e)||u!=='T'&&((e.owner||'F')!==scope.owner||e.access?.staff&&!e.access.staff.some(a=>a.id===(u==='A'?'A:'+db.operator?.id:'F:'+scope.owner)&&a.edit))))return send({error:'غير متاح'},403)
 if(!person||person.disabled||!audience(e,person))return send({error:'غير متاح'},403)
 const channel=e.id+person.id,now=Date.now()
 const viewers={T:'Moustafa Fathalla',F:'Fathalla Omar',A:'المساعد'}
 let channels=db.channels??={}
 if(b.op==='endVideo'){
 if(student)streams.delete(channel)
 else if(streams.has(channel))delete streams.get(channel).watchers[member?'A:'+member.id:u]
 let dirty=false
 for(const role of student?['T','F','A']:[u])if(channels[channel+role]){delete channels[channel+role];dirty=true}
 if(dirty&&!await write(row.v,JSON.stringify(db)))continue
 return send({ended:true})
 }
 if(e.closed||attempt?.end||attempt&&attempt.start+e.minutes*60000<now)return send({error:'انتهت المشاركة'},403)
 const permission=person.exceptions?.[e.id]
 if(b.op==='pulse')return send({permission})
 if(local){
 const current=streams.get(channel)
 if(b.op==='frame'&&student&&typeof b.frame==='string'&&b.frame.length<100000&&b.frame.startsWith('data:image/jpeg;base64,/9j/')){
 let item={frame:b.frame,at:now,watchers:current?.watchers||{}}
 streams.set(channel,item)
 setTimeout(()=>{if(streams.get(channel)===item)streams.delete(channel)},5500).unref()
 return send({permission,viewers:Object.keys(item.watchers).filter(k=>now-item.watchers[k]<3500).map(k=>k.startsWith('A:')?'المساعد '+(db.assistants?.find(x=>x.id===k.slice(2))?.username||''):viewers[k])})
 }
 if(b.op==='watch'&&watcher&&current&&attempt){current.watchers[member?'A:'+member.id:u]=now;return send({frame:current.frame})}
 return send({ended:true})
 }
 const role=student?b.viewer:u
 if(!['T','F','A'].includes(role)||role==='A'&&!(student?view(db,u).hasMonitor:allowed(db,'monitor')))return send({ended:true})
 const key=channel+role
 let room=channels[key]
 if(b.op==='signal'){
 if(!room||room.expires<now)return send({ended:true})
 return send(student?{answer:room.answer,nonce:room.nonce,permission}:{offer:room.offer,nonce:room.nonce})
 }
 if(typeof b.sdp!=='string'||b.sdp.length>24000||!b.sdp.includes('m=video')||b.sdp.includes('m=audio'))return send({error:'بث غير صالح'},400)
 if(b.op==='offer'&&student)room=channels[key]={offer:b.sdp,nonce:token(),expires:now+e.minutes*60000+30000}
 else if(b.op==='answer'&&watcher&&attempt&&room?.nonce===b.nonce&&room?.expires>now&&!room.answer)room.answer=b.sdp
 else return send({error:'غير متاح'},403)
 if(!await write(row.v,JSON.stringify(db)))continue
 return send({nonce:room.nonce})
 }
 if(['start','submit'].includes(b.op)&&student&&student.exceptions?.[b.exam]!=='yes'){
 const key=b.exam+u
 if(local?!streams.has(key):!['T','F'].some(r=>db.channels?.[key+r]?.expires>Date.now()))return send({error:'شغّل الكاميرا أو اطلب إعفاءً أولًا'},403)
 }
 if(b.op==='audio'){
  const kind=b.exam?'exam':b.task?'task':'lesson'
  const lesson=db[kind+'s']?.find(x=>x.id===b[kind])
  if(kind==='exam'&&student){
   const attempt=student.work?.[b.exam]
   if(!attempt?.start||attempt.end||lesson?.closed||!(Date.now()<attempt.start+lesson?.minutes*60000))return send({error:'خارج وقت المحاولة'},403)
  }
  if(u==='A'&&kind!=='lesson'&&!allowed(db,'grade'))return send({error:'غير متاح'},403)
  if(!lesson?.audio||!(student?audience(lesson,student):scope.resource(lesson)))return send({error:'غير متاح'},403)
  const data=local?local.prepare('select data from files where id=?').get(lesson.audio)?.data:await rpc('file_read',{file_id:lesson.audio})
  if(!data)return send({error:'الصوت غير موجود'},404)
  const clip=readClip(data,lesson.slices,b.index)
  if(!clip)return send({error:'لا يوجد مقطع'},404)
  return send({data:clip})
 }
 if(b.op==='localArabic'){
  if(!local||!(manager||u==='A'||student))return send({error:'غير متاح'},403)
  if(student&&inAttempt(db.exams,student))return send({error:'أكمل الامتحان أولًا.'},403)
  const {tutorRequest}=await import('./_arabic.js')
  return send(await tutorRequest(b))
 }
 if(b.op==='pdf'){
 let lesson=db.lessons.find(x=>x.id===b.lesson&&x.pdf)
 if(b.task){
 const task=db.tasks?.find(x=>x.id===b.task)
 if(!task||!student&&!scope.resource(task)||u==='A'&&!allowed(db,'grade'))return send({error:'غير متاح'},403)
 if(b.id){
 if(!student&&u!=='T'&&task.access?.staff&&!task.access.staff.some(a=>a.id===(u==='A'?'A:'+db.operator?.id:'F:'+scope.owner)&&(a.edit||a.marks)))return send({error:'غير متاح'},403)
 const owner=db.students.find(s=>s.id===b.id&&s.g===task.g)
 if(!owner||student&&owner.id!==student.id||u!=='T'&&!audience(task,owner))return send({error:'غير متاح'},403)
 lesson={g:task.g,pdf:owner.submissions?.[task.id]?.pdf}
 }else lesson=task
 }
 if(!student&&!b.task&&!scope.resource(lesson))return send({error:'غير متاح'},403)
 if(!lesson?.pdf||student&&!audience(b.task?db.tasks.find(t=>t.id===b.task):lesson,student))return send({error:'غير متاح'},403)
 const data=local?local.prepare('select data from files where id=?').get(lesson.pdf)?.data:await rpc('file_read',{file_id:lesson.pdf})
 if(!data)return send({error:'الملف غير موجود'},404)
 return send({data})
 }
 if(!login&&b.op!=='state'){
 delete b.hashServer;delete b.pdfServer;delete b.audioServer
 delete b.slicesServer
 if(b.op==='exam'&&b.clips){
  if(!(manager||u==='A'&&allowed(db,b.op)))return send({error:'غير متاح'},403)
  const packed=packAudio(b)
  if(!packed)return send({error:'راجع تسجيلات الأسئلة وحجمها'},400)
  b.audioData=packed.data
  b.slicesServer=packed.slices
  b.audioServer=crypto.randomUUID()
 }else if(['lesson','exam','task'].includes(b.op)&&b.audioData){
  if(!(manager||u==='A'&&allowed(db,b.op)))return send({error:'غير متاح'},403)
  if(!lessonAudio(b.audioData)||b.audioData.length+(b.data?.length||0)>4000000)return send({error:'اختر MP3 سليمًا. إجمالي المرفقات حتى ٣ ميجابايت.'},400)
  b.audioServer=crypto.randomUUID()
 }
 const custom=typeof b.custom==='string'?b.custom.trim():''
 if(b.custom){
 if(!(u==='F'&&(b.op==='account'||b.op==='code'&&(office(db,u)?office(db,u).accounts===2:scope.lead.accounts)))&&(u!=='T'||!(['account','code'].includes(b.op)||['instructor','assistant','guardian'].includes(b.op)&&b.member!==undefined&&b.rotate&&!b.disable)))return send({error:'تعيين كلمة المرور غير متاح لهذا الحساب'},403)
 if(custom.length<12||custom.length>128)return send({error:'اختر كلمة مرور من ١٢ إلى ١٢٨ حرفًا'},400)
 }
 const issue=async()=>{
 code=custom||token()
 const salt=token()
 return 'scrypt:'+salt+':'+await strong(code,salt)
 }
 if(b.op==='reveal')return send({error:'استخدم تعيين كلمة مرور جديدة.'},403)
 if(b.op==='faculty'){
 if(u!=='T'||db.primary?.disabled)return send({error:'استخدم إدارة المعلمين'},403)
 db.facultyHash=await issue();delete db.facultySalt;db.facultyRevoked=Date.now()+28800000
 if(!await write(row.v,JSON.stringify(db)))continue
 return send({...view(db,u),...community(db,u),security:u==='T'?securityState(db,issued||until):undefined,serverNow:Date.now(),localVideo:!!local,code})
 }
 if(b.op==='password'){
 if(!manager||typeof b.password!=='string'||b.password.trim().length<12||b.password.length>128)return send({error:'اختر كلمة مرور من ١٢ حرفًا على الأقل'},400)
 if(db.loginSalt?(await strong(String(b.old),db.loginSalt))!==db.adminPassword:hash(String(b.old))!==env.BAYAN_TEACHER_HASH)return send({error:'كلمة المرور الحالية غير صحيحة'},400)
 db.loginSalt=token();db.adminPassword=await strong(b.password.trim(),db.loginSalt);db.adminRevoked=Date.now()+28800000
 if(!await write(row.v,JSON.stringify(db)))continue
 cookie('',0);return send({login:true})
 }
 if((b.op==='guardian'&&manager||b.op==='instructor'&&u==='T')&&b.rotate&&!b.disable){b.hashServer=await issue()}
 if(b.op==='account'&&(manager||office(db,u)?.accounts===2)){b.hashServer=await issue()}
 if(b.op==='assistant'&&manager&&(b.rotate||b.disable)){
 if(b.member===undefined)db.assistantRevoked=Date.now()+28800000
 if(!b.disable){b.hashServer=await issue()}
 }
 if(['lesson','task','upload'].includes(b.op)&&b.data){
 if(!(manager||u==='A'&&allowed(db,b.op)||student&&b.op==='upload')||!validPdf(b.data))return send({error:'اختر ملف PDF صالحًا حتى ٣ ميجابايت'},400)
 b.pdfServer=crypto.randomUUID()
 }
 try{
  if(b.pdfServer)await inspectUpload(Buffer.from(b.data,'base64'))
  if(b.audioServer){
   await inspectUpload(Buffer.from(b.audioData,'base64'))
   if(b.slicesServer)for(const clip of b.clips)if(clip)await inspectUpload(Buffer.from(clip,'base64'))
  }
 }catch(e){return scanError(e)}
 const attempt=targeted?student?.work?.[b.exam]:null
 const previous=attempt?.draft??null
 try{
 if(b.op==='code'){b.hash=await issue()}
 const fromLead=b.op==='account'&&b.leadId
 let leads
 if(fromLead){
  if(u!=='T')return send({error:'للإدارة فقط'},403)
  leads=await storeAdmissions('list',{admin:true,levels:[]})
  const lead=leads.find(x=>x.id===b.leadId)
  if(!lead||lead.state!=='confirmed'||lead.grade!==b.g)return send({error:'راجع تأكيد الطلب والصف'},409)
  if(b.sendInvite==='on'){
   if(custom||b.activateLink!=='on'||!lead.email)return send({error:'اختر رابط التفعيل واترك كلمة المرور فارغة وتأكد من وجود بريد.'},400)
   recipient=lead.email
  }
  b.name=lead.name
 }
 track(db,u,b)
 act(db,u,b)
 if(fromLead&&!linkLead(db,leads,{item:b.leadId,prior:'',student:db.students.at(-1).id}))
  return send({error:'تعذر الربط. حدّث طلبات الانضمام قبل المحاولة مجددًا.'},409)
 if(fromLead&&!custom&&b.activateLink==='on'){
  const learner=db.students.at(-1)
  activation=token()
  db.activationTickets=[...(db.activationTickets||[]).filter(t=>t.until>Date.now()),{id:learner.id,version:hash(learner.hash),digest:hash(activation),until:Date.now()+1800000}]
  code=undefined
 }
 if(b.op==='code')delete db.students.find(s=>s.id===b.id).encrypted
 if(db.channels)for(let [key,room] of Object.entries(db.channels)){
 if(room.expires<Date.now()||b.op==='submit'&&key.startsWith(b.exam+u)||b.op==='close'&&key.startsWith(b.exam))delete db.channels[key]
 }
 if(b.op==='code'&&code)db.students.find(s=>s.id===b.id).revoked=Date.now()+28800000
 }catch(e){return send({error:/^[ء-ي]/.test(e.message)?e.message:'بيانات غير صالحة'},400)}
 if(b.op==='draft'){
 const saved=targeted?await rpc('save_answer',{student_in:u,exam_in:b.exam,answers_in:b.answers,until_in:Number(until),start_in:attempt.start,previous_in:previous}):await write(row.v,JSON.stringify(db))
 if(!saved)continue
 return send({saved:true})
 }
 if(b.audioServer){
  if(local)local.prepare('insert into files values(?,?)').run(b.audioServer,b.audioData)
  else await rpc('file_add',{file_id:b.audioServer,file_data:b.audioData})
 }
 if(b.pdfServer){
 if(local)local.prepare('insert into files values(?,?)').run(b.pdfServer,b.data)
 else await rpc('file_add',{file_id:b.pdfServer,file_data:b.data})
 }
 if(!await write(row.v,JSON.stringify(db)))continue
 if(activation&&recipient)delivery=!local&&await acceptance(env,recipient,activation)
 await alertTelegram(db,initialSequence).catch(()=>{})
 if(db.devices?.length&&db.pushKeys&&db.sequence>initialSequence){
 const task=dispatchPush(db,initialSequence).catch(()=>console.warn('Delivery unavailable'))
 if(!local)try{(await import('@vercel/functions')).waitUntil(task)}catch{}
 }
 }
 return send({...view(db,u),...community(db,u),security:u==='T'?securityState(db,issued||until):undefined,serverNow:Date.now(),localVideo:!!local,code,activation,delivery})
 }
 send({error:'تحديث متزامن، أعد المحاولة'},409)
 }catch(err){
 const incident=randomBytes(6).toString('hex')
 const database=err?.message==='db'||err?.code==='ERR_SQLITE_ERROR'
 const timeout=err?.name==='TimeoutError'
 const category=database?'storage':timeout?'timeout':'internal'
 console.error(JSON.stringify({event:'bayan_incident',incident,category}))
 send({error:(database?'تعذر الاتصال بقاعدة البيانات':timeout?'انتهت مهلة الطلب':'حدث خطأ داخلي')+' · '+incident},timeout?504:database?503:500)
 }
}
// A device gets only a generic notice. Resolve its current scope on every delivery.
function pendingFor(db,device,since,mode){
 const {principal,context,until}=device
 if(until<=Date.now())return false
 let u=principal
 const d={...db}
 d.events=[]
 for(const event of db.events){if(event.seq<=since)break;if(event.seq)d.events.push(event)}
 if(u.startsWith('P:')){
  const a=db.guardians?.find(x=>'P:'+x.id===u)
  if(!a||a.disabled||a.revoked>=until)return false
 }else if(u.startsWith('F:')){
  d.instructor=db.teachers?.find(x=>'F:'+x.id===u)
  if(!d.instructor||d.instructor.disabled||d.instructor.revoked>=until)return false
  u='F'
 }else if(u.startsWith('A:')){
  const a=db.assistants?.find(x=>'A:'+x.id===u)
  const link=linksOf(a).find(x=>x.lead===context)
  if(!a||!link||a.disabled||a.revoked>=until)return false
  d.operator={id:a.id,username:a.username,...link};u='A'
 }else if(u==='T'){if(db.adminRevoked>=until||db.endedSessions?.includes(Number(until)))return false}
 else if(u==='F'){if(db.facultyRevoked>=until||!db.facultyHash)return false}
 else if(u==='A'){if(db.assistantRevoked>=until||!db.assistantHash)return false}
 else{
  const s=db.students.find(x=>x.id===u)
  if(!s||s.disabled||s.revoked>=until)return false
 }
 if(mode==='week')return weekly(u.startsWith('P:')?guardianView(d,u).children:null,Date.now())
 if(mode==='slots'||mode==='exams'||mode==='agenda'){
  const select=id=>{
   const profile=view(d,id)
   if(mode==='slots')return profile.slots
   const exams=examsFor(profile,Date.now())
   return mode==='exams'?exams:[...profile.slots,...exams]
  }
  if(u.startsWith('P:')){
   const guardian=db.guardians.find(a=>'P:'+a.id===u)
   const entries=db.students.filter(s=>!s.disabled&&guardian.children.includes(s.id)).flatMap(s=>select(s.id))
   return [...new Map(entries.map(x=>[x.id||x.when,x])).values()]
  }
  return select(u)
 }
 return inbox(d,u).some(x=>x.unread&&x.seq>since)
}
async function dispatchPush(db,since){
 const {sendNotification}=await import('web-push')
 const targets=[...new Map(db.devices.filter(x=>pendingFor(db,x,since)).map(x=>[x.subscription.endpoint,x])).values()]
 const vapidDetails={subject:'https://bayan-arabic-school.vercel.app/',...db.pushKeys}
 for(let i=0;i<targets.length;i+=25){
  await Promise.allSettled(targets.slice(i,i+25).map(x=>sendNotification(x.subscription,JSON.stringify({seq:db.sequence}),{TTL:600,timeout:4000,vapidDetails})))
 }
}
function validPush(sub){
 try{
  const url=new URL(sub.endpoint)
  return url.protocol==='https:'&&!url.port&&!url.username&&!url.password&&
   ['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','push.services.mozilla.com','wns2-par02p.notify.windows.com'].includes(url.hostname)&&
   sub.endpoint.length<2048&&/^[\w-]{87}$/.test(sub.keys.p256dh)&&/^[\w-]{22}$/.test(sub.keys.auth)
 }catch{return false}
}

async function verifyAdmin(db,value){
 if(typeof value!=='string'||value.length>128)return false
 return db.loginSalt?same((await strong(value.trim(),db.loginSalt)),db.adminPassword):same(hash(value.trim()),env.BAYAN_TEACHER_HASH)
}
async function otpClock(secret,code,last=-1){
 if(!/^\d{6}$/.test(code))return null
 const {TOTP}=await import('otpauth')
 const clock=new TOTP({secret,label:'Admin',issuer:'Bayan',period:30,digits:6})
 const timestamp=Date.now()
 const delta=clock.validate({token:code,timestamp,window:1})
 const counter=Math.floor(timestamp/30000)+delta
 return delta===null||counter<=last?null:counter
}
async function verifyFactor(db,code){
 if(!db.mfa||typeof code!=='string')return false
 const value=code.trim()
 const pos=db.mfa.recovery.indexOf(hash(value))
 if(pos>=0){db.mfa.recovery.splice(pos,1);return true}
 const counter=await otpClock(vault('admin-mfa',db.mfa.secret,true),value,db.mfa.last)
 if(counter===null)return false
 db.mfa.last=counter
 return true
}
function auditAdmin(db,action,req){
 const agent=req.headers['user-agent']||''
 const device=/Android/i.test(agent)?'Android':/iPhone|iPad/i.test(agent)?'iOS':/Windows/i.test(agent)?'Windows':/Macintosh/i.test(agent)?'Mac':/Linux/i.test(agent)?'Linux':'جهاز آخر'
 db.adminHistory=[{at:Date.now(),action,device},...(db.adminHistory||[])].slice(0,30)
}
function endSession(db,expires){
 db.routes=(db.routes||[]).filter(x=>x.principal!=='T'||x.until!==expires)
 db.adminSessions=(db.adminSessions||[]).filter(x=>x.until!==expires)
 db.endedSessions=[...new Set([...(db.endedSessions||[]).filter(x=>x>Date.now()),expires])]
 db.devices=(db.devices||[]).filter(x=>!(x.principal==='T'&&x.until===expires))
}
function securityState(db,current){
 const sessions=(db.adminSessions||[]).filter(x=>x.until>Date.now()&&x.until>(db.adminRevoked||0)).map(x=>({...x,current:x.until===Number(current)}))
 return {sessions,enabled:!!db.mfa,remaining:db.mfa?.recovery?.length||0,history:db.adminHistory||[]}
}
