import {timingSafeEqual} from 'node:crypto'

export function telegramAPI(token,request=fetch){
 return async ({target,message})=>{
  const result=await request('https://api.telegram.org/bot'+token+'/sendMessage',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(6500),
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({chat_id:target,text:message,link_preview_options:{is_disabled:true}})
  })
  return result.ok&&(await result.json()).ok===true
 }
}
export async function flushTelegram(relay,send){
 const poll=text=>relay({channel:'telegram',action:'poll',sender:'batch-v2',text})
 for(let batch=0;batch<24;batch++){
  const {out}=await poll('')
  if(!out.length)return
  const accepted=[]
  for(let i=0;i<out.length;i+=5){
   await Promise.all(out.slice(i,i+5).map(async item=>{
    try{if(await send(item))accepted.push(item.receipt)}catch{}
   }))
  }
  if(accepted.length)await poll(accepted.join(','))
  if(out.length<25)return
  await new Promise(resolve=>setTimeout(resolve,1100))
 }
}
export function webhook(env,relay,send){
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  const secret=env.BAYAN_TG_HOOK
  const key=req.headers['x-telegram-bot-api-secret-token']
  if(req.method!=='POST'||env.VERCEL_ENV!=='production'||!env.BAYAN_TG_TOKEN||
    !secret||secret.length<32||typeof key!=='string'||Buffer.byteLength(secret)!==Buffer.byteLength(key)||
    !timingSafeEqual(Buffer.from(secret),Buffer.from(key)))return res.status(403).end()
  const {message:m,update_id:id}=req.body||{}
  if(!Number.isSafeInteger(id)||id<0||m?.chat?.type!=='private'||m.from?.is_bot||
     !Number.isSafeInteger(m.chat.id)||m.chat.id!==m.from?.id||typeof m.text!=='string')return res.status(200).end()
  const text=m.text.trim()
  if(!/^(?:[a-f0-9]{32}|إيقاف|ايقاف|stop|ملخص|إشعارات|مواعيدي|اليوم|غدا|غدًا|حصصي|[/](?:start|help|stop|status|today|tomorrow|schedule))$/i.test(text))return res.status(200).end()
  try{
   const sender=String(m.chat.id)
   const result=await relay({channel:'telegram',action:'receive',sender,text},id)
   if(!result.duplicate){
    const message=result.out.find(x=>x.target===sender)?.message||
     'افتح جرس الإشعارات في بيان واربط حسابك بكود جديد خلال خمس دقائق. الأوامر بعد الربط · اليوم، غدا، مواعيدي، ملخص، إيقاف. لا تشارك كلمة مرورك.'
    if(!await send({target:sender,message}))console.warn('Telegram reply declined')
   }
   return res.status(200).end()
  }catch{return res.status(503).end()}
 }
}
