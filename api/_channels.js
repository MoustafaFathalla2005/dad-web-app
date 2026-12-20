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
export function routeMessages(db,b,pendingFor,vault){
 const channel=b.channel,now=Date.now()
 const list=db.routes||[]
 const out=[]
 if(!['telegram','whatsapp'].includes(channel)||!db.channelConfig?.[channel])return {out}
 const cipherKey=x=>'destination:'+x.channel+':'+x.principal+':'+x.context
 if(b.action==='receive'){
  const target=b.sender
  if(typeof target!=='string'||!/^[1-9]\d{4,17}$/.test(target)||typeof b.text!=='string'||b.text.length>160)return {out}
  const text=b.text.trim()
  const account=digest(channel+':'+target)
  if(/^(stop|إيقاف|ايقاف|\/stop)$/i.test(text)){
   if(!list.some(x=>x.account===account))return {out}
   db.routes=list.filter(x=>x.account!==account)
   out.push({target,message:'تم إيقاف تنبيهات بيان.'})
  }else if(/^(ملخص|إشعارات|\/status)$/i.test(text)){
   if(list.some(x=>x.account===account&&x.until>now))out.push({target,message:'افتح حسابك لمراجعة الإشعارات '+url})
  }else{
   const x=list.find(r=>r.channel===channel&&r.pin===digest(text)&&r.expires>now&&r.until>now)
   if(!x)return {out}
   x.destination=vault(cipherKey(x),target)
   x.account=account
   delete x.pin;delete x.expires
   db.routes=list.filter(r=>r===x||r.account!==account)
   out.push({target,message:'تم ربط بيان حتى انتهاء الجلسة. أرسل إيقاف لإلغاء التنبيهات أو ملخص لفتح المنصة.'})
  }
 }else if(b.action==='poll'){
  for(const x of list){
   if(out.length>=25)break
   if(x.channel!==channel||!x.destination||x.until<=now||!(db.sequence>x.since)||!pendingFor(db,x,x.since))continue
   out.push({target:vault(cipherKey(x),x.destination,true),message:'لديك تحديث جديد في بيان. راجعه من حسابك '+url})
   x.since=db.sequence
  }
 }
 return {out}
}
