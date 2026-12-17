import {roster,teachingScope,check} from '../public/core.js'
import {randomUUID} from 'node:crypto'

const initial={phones:['+201203647599'],emails:['moustafa05omar@gmail.com'],payment:'01203647599',link:'https://ipn.eg/S/moustafafathalla_/instapay/1Boao2',headline:'من أول حرف إلى آخر امتحان'}
export const directory=value=>value?.phones?value:initial
function text(value,max){
 check(typeof value==='string'&&value.trim()&&value.length<=max,'راجع النص وطوله')
 return value.trim()
}
function addresses(value,pattern){
 const list=[...new Set(text(value,1200).split(/\r?\n/).map(x=>x.trim()).filter(Boolean))]
 check(list.length&&list.length<=8&&list.every(x=>pattern.test(x)),'اكتب كل وسيلة تواصل في سطر مستقل وبصيغة صحيحة')
 return list
}
function settings(b){
 const payment=(b.payment||'').trim(),link=(b.link||'').trim()
 check(!payment||/^01[0125]\d{8}$/.test(payment),'راجع رقم إنستا باي المحلي')
 check(!link||payment&&/^https:\/\/(?:www\.)?ipn\.eg\/[\w/?=.%&+-]{1,400}$/.test(link),'أدخل رابط استلام رسمي من تطبيق إنستا باي على ipn.eg')
 return {phones:addresses(b.phones,/^\+?\d{8,15}$/),emails:addresses(b.emails,/^[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}$/),payment,link,headline:text(b.headline,100)}
}
const isManager=u=>u==='F'||u==='T'
function children(db,u){
 const parent=db.guardians?.find(x=>'P:'+x.id===u&&!x.disabled)
 return db.students.filter(s=>!s.disabled&&(parent?parent.children.includes(s.id):s.id===u))
}
function teachers(db,s){
 const linked=new Set((db.groups||[]).filter(g=>g.g===s.g&&g.members.includes(s.id)).map(g=>g.owner||'F'))
 if(s.enrolledBy)linked.add(s.enrolledBy)
 const available=roster(db).filter(t=>t.active&&t.levels.includes(s.g))
 const assigned=available.filter(t=>linked.has(t.id))
 return (assigned.length?assigned:available).map(({id,name,subject})=>({id,name,subject}))
}
export function community(db,u){
 const contacts=directory(db.contacts)
 if(u==='A')return {contacts}
 const kids=isManager(u)?[]:children(db,u),scope=teachingScope(db,u)
 const complaints=(db.complaints||[]).filter(c=>u==='T'||(u==='F'?scope.resource(c):c.author===u&&kids.some(s=>s.id===c.child)))
 return {contacts,complaints,advisers:Object.fromEntries(kids.map(s=>[s.id,teachers(db,s)]))}
}
export function changeCommunity(db,u,b){
 if(b.op==='contacts'){
  check(u==='T','تعديل التواصل للأدمن فقط')
  db.contacts={...settings(b),...(db.contacts?.identity?{identity:db.contacts.identity}:{})}
  return
 }
 if(b.op==='resolve'){
  check(isManager(u),'ليست لديك صلاحية')
  const c=community(db,u).complaints.find(x=>x.id===b.ticket)
  check(c&&!c.closed,'تمت معالجة الشكوى أو أنها خارج نطاقك')
  c.answer=text(b.answer,1500)
  c.closed=Date.now()
  c.by=u==='T'?'الإدارة':teachingScope(db,u).lead.name
  return
 }
 check(b.op==='complaint'&&!isManager(u)&&u!=='A','غير مسموح')
 const kid=children(db,u).find(s=>s.id===b.child)
 check(kid,'الحساب غير مرتبط بالطالب')
 const list=teachers(db,kid),owner=list.find(t=>t.id===b.owner)
 check(owner||!list.length&&!b.owner,'اختر مدرس الطالب')
 const parent=db.guardians?.find(x=>'P:'+x.id===u)
 const now=Date.now(),body=text(b.message,1500)
 db.complaints??=[]
 check(!db.complaints.some(c=>c.author===u&&c.child===kid.id&&c.message===body&&now-c.at<60000),'تم إرسال نفس الشكوى بالفعل')
 db.complaints.unshift({id:randomUUID(),author:u,name:parent?.name||kid.name,role:parent?'ولي أمر':'طالب',child:kid.id,student:kid.name,g:kid.g,owner:owner?.id||'admin-only',teacher:owner?.name||'الإدارة',message:body,at:now})
 db.events.unshift({seq:db.sequence=(db.sequence||0)+1,kind:'complaint',label:'شكوى جديدة',owner:owner?.id||'admin-only',g:kid.g,at:now,role:parent?'P':'S'})
}