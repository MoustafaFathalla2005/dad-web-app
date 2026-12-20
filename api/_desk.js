import {randomUUID} from 'node:crypto'
import {canLink,day,linksOf,roster,teachingScope} from '../public/core.js'

function requireValid(ok){if(!ok)throw Error('غير متاح لهذا الحساب أو تغيرت حالة الطلب')}
export function desk(db,u,b){
 const admin=u==='T',teacher=u==='F',helper=u==='A',parent=u.startsWith('P:')
 requireValid(admin||teacher||helper||parent)
 const scope=teachingScope(db,u)
 const leads=roster(db).filter(t=>t.active&&(admin||parent||t.id===scope.owner))
 const targets=[]
 const children=parent?db.guardians.find(x=>'P:'+x.id===u&&!x.disabled)?.children||[]:[]
 for(const lead of leads){
  if(parent){
   for(const s of db.students.filter(x=>children.includes(x.id)&&canLink(db,lead.id,x))){
    targets.push({lead:lead.id,child:s.id,label:s.name+' · '+lead.name+' · '+lead.subject})
   }
  }else for(const m of db.assistants||[]){
   if(m.disabled||helper&&m.id!==db.operator?.id)continue
   const link=linksOf(m).find(x=>x.lead===lead.id)
   if(link?.levels.some(g=>lead.levels.includes(g)&&link.limit.includes(g)))targets.push({lead:lead.id,member:m.id,label:lead.name+' · '+m.username})
  }
 }
 const rows=db.deskItems||[]
 function visible(x){
  if(admin)return true
  if(x.child){
   const s=db.students.find(t=>t.id===x.child)
   return (parent&&x.parent===u&&children.includes(x.child)||teacher&&x.lead===scope.owner)&&canLink(db,x.lead,s)
  }
  return !parent&&targets.some(t=>t.member===x.member&&t.lead===x.lead)
 }
 const result=()=>({targets,rows:rows.filter(visible).map(x=>({...x,label:x.child?db.students.find(t=>t.id===x.child)?.name:db.assistants?.find(t=>t.id===x.member)?.username,teacher:leads.find(t=>t.id===x.lead)?.name}))})
 if(b.action==='list')return result()
 if(b.action==='create'){
  const t=targets.find(x=>x.lead===b.lead&&(parent?x.child===b.child:x.member===b.member))
  requireValid(t&&typeof b.text==='string'&&b.text.trim().length>=3&&b.text.length<=240)
  requireValid(typeof b.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(b.date)&&b.date>=day()&&new Date(b.date).toISOString().slice(0,10)===b.date)
  const kind=parent?'موعد':helper?'طلب موافقة':'مهمة'
  const x={id:randomUUID(),kind,lead:t.lead,member:t.member,child:t.child,parent:parent?u:undefined,date:b.date,text:b.text.trim(),at:Date.now(),state:'انتظار'}
  if(parent){
   requireValid(/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time))
   x.time=b.time
  }
  requireValid(rows.filter(r=>r.lead===x.lead&&r.member===x.member&&r.parent===x.parent&&r.kind===kind&&r.state==='انتظار').length<50)
  requireValid(!rows.some(r=>r.lead===x.lead&&r.member===x.member&&r.child===x.child&&r.date===x.date&&r.time===x.time&&r.text===x.text&&r.kind===kind&&r.state==='انتظار'))
  rows.unshift(x)
  db.deskItems=rows
 }else{
  const x=rows.find(r=>r.id===b.id&&visible(r))
  requireValid(x?.state==='انتظار')
  if(b.action==='done')requireValid(x.kind==='مهمة'&&(helper||admin||teacher))
  else requireValid((teacher||admin)&&x.kind!=='مهمة'&&['approve','reject'].includes(b.action))
  if(x.child&&b.action==='approve')requireValid(!rows.some(r=>r.child&&r.lead===x.lead&&r.date===x.date&&r.time===x.time&&r.state==='مقبول'))
  x.state={approve:'مقبول',reject:'مرفوض',done:'تمت'}[b.action]
  x.updated=Date.now()
 }
 return result()
}
