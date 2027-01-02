import {randomUUID,createHmac} from 'node:crypto'
import {roster} from '../public/core.js'

export function initAdmissions(sql){
 sql.exec('CREATE TABLE IF NOT EXISTS admissions(id TEXT PRIMARY KEY,created INTEGER,source TEXT,state TEXT,details TEXT)')
}
export function catalog(db){
 return roster(db).filter(t=>t.active&&(t.listed??(t.id==='F'))).map(({id,name,subject,levels})=>({id,name:id==='F'?'فتح الله عمر':name,subject,levels}))
}
export function requestData(b,ip,secret){
 const phone=String(b.phone||'').replace(/[٠-٩]/g,x=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))).replace(/[\s-]/g,'').replace(/^\+20/,'0')
 const email=typeof b.email==='string'?b.email.trim().toLowerCase():''
 if(email&&(email.length>200||!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)))return null
 const photo=typeof b.photo==='string'&&/^[a-zA-Z0-9_-]{20,100}$/.test(b.photo)?b.photo:''
 const name=String(b.firstName||'').trim().replace(/\s+/g,' ')
 if(!/^[\p{L}\p{M} .'-]{2,55}$/u.test(name)||!/^01[0125]\d{8}$/.test(phone)||b.website||b.consent!==true||
 !Number.isInteger(b.grade)||b.grade<0||b.grade>11||typeof b.owner!=='string'||b.owner.length>60||
 !['morning','afternoon','evening','flexible'].includes(b.time))return null
 return {id:randomUUID(),...(email?{email}:{}),...(photo?{photo}:{}),...(['friend','facebook','whatsapp','search','other'].includes(b.channel)?{channel:b.channel}:{}),owner:b.owner,name,phone,...(/^[A-F0-9]{10}$/.test(String(b.referral||"").toUpperCase())?{referral:String(b.referral).toUpperCase()}:{}),grade:b.grade,time:b.time,source:createHmac('sha256',secret).update('admission:'+ip).digest('hex')}
}
export function localAdmissions(sql,action,p,getCatalog){
 const now=Date.now()
 if(action==='request'){
  if(!getCatalog().some(t=>t.id===p.owner&&t.levels.includes(p.grade)))return 'unavailable'
  if(sql.prepare('select count(*) n from admissions where source=? and created>?').get(p.source,now-3600000).n>=8)return 'limited'
  const {source,...details}=p
  const duplicate=sql.prepare("select details from admissions where state!='closed' and created>?").all(now-86400000).some(r=>{
   const x=JSON.parse(r.details)
   return ['owner','grade','phone','name'].every(k=>x[k]===p[k])
  })
  if(!duplicate)sql.prepare('insert into admissions values(?,?,?,?,?)').run(p.id,now,source,'new',JSON.stringify(details))
  return 'ok'
 }
 const rows=sql.prepare('select created,state,details from admissions order by created desc').all()
 .map(({created,state,details})=>({...JSON.parse(details),state,created}))
 .filter(x=>p.admin||x.owner===p.owner&&p.levels.includes(x.grade))
 if(action==='count')return rows.filter(x=>x.state==='new').length
 if(action==='list')return rows
 if(!rows.some(x=>x.id===p.id))return false
 return !!sql.prepare("update admissions set state=?,details=json_set(details,'$.slot',?) where id=? and state=?").run(p.state,p.slot,p.id,p.previous).changes
}
export async function teamAdmissions(b,u,scope,store,send){
 if(!['T','F'].includes(u))return send({error:'الطلبات للإدارة والمعلم فقط'},403)
 const filter={admin:u==='T',owner:scope.owner,levels:scope.levels}
 if(b.op==='admissions'&&b.countOnly===true)return send({count:await store('count',filter)})
 if(b.op==='admissionStatus'){
  const slot=b.state==='confirmed'?b.slot:null
  if(b.state==='confirmed'&&(!Number.isSafeInteger(slot)||slot<Date.now()||slot>Date.now()+366*86400000))return send({error:'حدّد موعدًا قادمًا خلال سنة لتأكيد الحجز.'},400)
  if(typeof b.item!=='string'||typeof b.previous!=='string'||!['new','contacted','confirmed','closed'].includes(b.state))return send({error:'راجع حالة الطلب'},400)
  const ok=await store('change',{...filter,id:b.item,state:b.state,previous:b.previous,slot})
  if(!ok)return send({error:'الطلب غير متاح أو تغيّر. حدّث القائمة.'},409)
 }
 const requests=await store('list',filter)
 return send({requests:u==='T'?requests:requests.map(({email,photo,...rest})=>rest)})
}
