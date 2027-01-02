import {cairo} from './_bot.js'
import {cipherKey} from './_vault.js'
import {randomBytes,createHash} from 'node:crypto'
const digest=s=>createHash('sha256').update(s).digest('hex')
const url='https://bayan-arabic-school.vercel.app/?inbox=1'
export function linkChannel(db,b,principal,context,until){
 const config=db.channelConfig
 const list=db.routes??=[]
 const match=x=>x.principal===principal&&x.context===context
 if(b.action==='list')return {channels:['telegram','whatsapp'].map(channel=>({channel,handle:config?.[channel],linked:list.some(x=>match(x)&&x.channel===channel&&x.destination&&x.until>Date.now())}))}
 const channel=b.channel
 if(!['telegram','whatsapp'].includes(channel)||!config?.[channel])throw Error('القناة غير متاحة')
 db.routes=list.filter(x=>x.until>Date.now()&&!(match(x)&&x.channel===channel))
 if(b.action==='stop')return {stopped:true}
 if(b.action!=='pair')throw Error('غير متاح')
 const code=randomBytes(16).toString('hex')
 db.routes.push({principal,context,channel,until:Number(until),pin:digest(code),expires:Date.now()+300000,since:db.sequence||0})
 return {code}
}
export function timetable(slots,text,now){
 const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo',dateStyle:'short',timeStyle:'short',hourCycle:'h23'})
 const local=clock.format(now).replace(' ','T')
 const date=local.slice(0,10)
 const tomorrow=new Date(Date.parse(date)+86400000).toISOString().slice(0,10)
 const day=/^(اليوم|[/]today)$/i.test(text)?date:/^(غدا|غدًا|[/]tomorrow)$/i.test(text)?tomorrow:''
 const upcoming=slots.filter(x=>x.when>=local&&x.when.startsWith(day)).sort((a,b)=>a.when.localeCompare(b.when))
 return (upcoming.length?'المواعيد القادمة بتوقيت القاهرة\n'+upcoming.slice(0,6).map(x=>(x.exam?'امتحان · ':'حصة · ')+x.when.slice(0,16).replace('T',' ')+' · '+(x.duration||'—')+' دقيقة').join('\n'):'لا توجد مواعيد قادمة '+(day?'في هذا اليوم':'في الجدول'))+'\n'+url
}
export function routeMessages(db,b,pendingFor,vault){
 const channel=b.channel,now=Date.now()
 const list=db.routes||[]
 const out=[]
 if(!['telegram','whatsapp'].includes(channel)||!db.channelConfig?.[channel])return {out}
 if(b.action==='receive'){
  const target=b.sender
  if(typeof target!=='string'||!/^[1-9]\d{4,17}$/.test(target)||typeof b.text!=='string'||b.text.length>160)return {out}
  const text=b.text.trim()
  const account=digest(channel+':'+target)
  if(/^(stop|إيقاف|ايقاف|\/stop)$/i.test(text)){
   if(!list.some(x=>x.account===account))return {out}
   db.routes=list.filter(x=>x.account!==account)
   out.push({target,message:'تم إيقاف تنبيهات بيان.'})
  }else if(['/remind','/mute','/week','/exams'].includes(text)){
   const route=list.find(x=>x.channel===channel&&x.account===account&&x.until>now)
   if(!route)return {out}
   if(text==='/week'){
    const message=pendingFor(db,route,0,'week')
    if(typeof message==='string')out.push({target,message})
   }else if(text==='/exams'){
    const exams=pendingFor(db,route,0,'exams')
    if(Array.isArray(exams))out.push({target,message:exams.length?timetable(exams,text,now):'لا توجد امتحانات قادمة بموعد فتح محدد.'})
   }else{
    route.remind=text==='/remind'
    out.push({target,message:route.remind?'تم تفعيل ملخص صباحي للمواعيد خلال ٢٤ ساعة وتقرير السبت لولي الأمر أثناء صلاحية الربط فقط.':'تم إيقاف التذكير الصباحي.'})
   }
  }else if(/^(مواعيدي|حصصي|اليوم|غدا|غدًا|[/](schedule|today|tomorrow))$/i.test(text)){
   const route=list.find(x=>x.channel===channel&&x.account===account&&x.until>now)
   const slots=route&&pendingFor(db,route,0,'slots')
   if(Array.isArray(slots))out.push({target,message:timetable(slots,text,now)})
  }else if(/^(ملخص|إشعارات|\/status)$/i.test(text)){
   if(list.some(x=>x.account===account&&x.until>now))out.push({target,message:'افتح حسابك لمراجعة الإشعارات '+url})
  }else{
   const x=list.find(r=>r.channel===channel&&r.pin===digest(text)&&r.expires>now&&r.until>now)
   if(!x)return {out}
   x.destination=vault(cipherKey(x),target)
   x.account=account
   delete x.pin;delete x.expires
   db.routes=list.filter(r=>r===x||r.account!==account)
   out.push({target,message:'تم ربط بيان حتى انتهاء الجلسة. أرسل إيقاف لإلغاء التنبيهات أو مواعيدي أو اليوم أو غدا أو ملخص لفتح المنصة.'})
  }
 }else if(b.action==='morning'&&channel==='telegram'){
  const date=cairo(now).slice(0,10)
  for(const route of list){
   if(route.channel!==channel||!route.destination||route.until<=now||!route.remind||route.lastMorning===date)continue
   try{
    const slots=pendingFor(db,route,0,'agenda')
    if(!Array.isArray(slots))continue
    const near=slots.filter(s=>s.when>=cairo(now)&&s.when<cairo(now+86400000))
    const parts=[]
    if(near.length)parts.push('خلال ٢٤ ساعة · '+timetable(near,'',now))
    if(route.principal.startsWith('P:')&&new Date(date).getUTCDay()===6)parts.push(pendingFor(db,route,0,'week'))
    if(parts.length){
     out.push({target:vault(cipherKey(route),route.destination,true),message:parts.join('\n')})
     route.lastMorning=date
    }
   }catch{continue}
  }
 }else if(b.action==='poll'){
  const reliable=channel==='telegram'&&b.sender==='batch-v2'
  if(reliable&&b.text){
   const ids=new Set(String(b.text).split(',').slice(0,25))
   for(const x of list){
    if(x.channel!==channel||!x.lease||!ids.has(x.lease.id))continue
    x.since=x.lease.seq
    delete x.lease
    out.push({confirmed:true})
   }
   return {out}
  }
  for(const x of list){
   if(out.length>=25)break
   if(x.channel!==channel||!x.destination||x.until<=now||!(db.sequence>x.since)||!pendingFor(db,x,x.since))continue
   if(x.lease?.expires>now)continue
   const item={target:vault(cipherKey(x),x.destination,true),message:'لديك تحديث جديد في بيان. راجعه من حسابك '+url}
   if(reliable){
    item.receipt=randomBytes(16).toString('hex')
    x.lease={id:item.receipt,seq:db.sequence,expires:now+180000}
   }else x.since=db.sequence
   out.push(item)
  }
 }
 return {out}
}
