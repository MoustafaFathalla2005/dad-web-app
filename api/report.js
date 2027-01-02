import {timingSafeEqual} from 'node:crypto'
import {telegramAPI} from './_telegram.js'
import {rpc,cloudRelay} from './school.js'
import {digest} from './_digest.js'
import nodemailer from 'nodemailer'

function authorized(header,secret){
 if(!secret||secret.length<32||typeof header!=='string')return false
 const left=Buffer.from(header),right=Buffer.from('Bearer '+secret)
 return left.length===right.length&&timingSafeEqual(left,right)
}
async function summary(){
 const [data,count,health]=await Promise.all([
  rpc('read',{}),rpc('admissions',{action_in:'count',p:{admin:true,levels:[]}}),
  rpc('watch',{}).catch(()=>null)
 ])
 return digest(JSON.parse(data.body),count,health)
}
function transport(env){
 return nodemailer.createTransport({
  host:'smtp.gmail.com',port:465,secure:true,connectionTimeout:10000,greetingTimeout:8000,socketTimeout:18000,
  auth:{user:env.BAYAN_MAIL_USER,pass:env.BAYAN_MAIL_PASSWORD}
 })
}
export function createReport({env=process.env,db=rpc,load=summary,connect=transport}={}){
 return async function report(req,res){
  res.setHeader('Cache-Control','no-store')
  const reply=(code,body)=>res.status(code).json(body)
  const local=req.method==='POST'
  if(env.VERCEL_ENV!=='production'||(!local&&req.method!=='GET')||
   !authorized(req.headers.authorization,local?env.BAYAN_LOCAL_REPORT:env.CRON_SECRET))
   return reply(403,{error:'denied'})
  const source=local?'local':'cloud'
  const record=action=>db('daily_mail',{source_in:source,action_in:action})
  let stage='prepare'
  try{
   if(local&&req.body?.action==='sent')return reply(200,{confirmed:await record('sent')})
   if(local&&req.body?.action!=='claim')return reply(400,{error:'action'})
   if(!local&&env.BAYAN_TG_TOKEN){
    try{
     const {out}=await cloudRelay({channel:'telegram',action:'morning'})
     const send=telegramAPI(env.BAYAN_TG_TOKEN)
     for(let i=0;i<out.length;i+=5){
      const results=await Promise.allSettled(out.slice(i,i+5).map(send))
      if(results.some(r=>!r.value))console.warn('Morning delivery incomplete')
      if(i+5<out.length)await new Promise(resolve=>setTimeout(resolve,1100))
     }
    }catch{console.warn('Morning schedule unavailable')}
   }
   const report=await load()
   const mail=local?null:connect(env)
   if(mail)await mail.verify()
   if(!await record('claim'))return reply(200,local?[]:{status:'already_reserved'})
   if(local)return reply(200,[{message:report.message}])
   stage='submit'
   const user=env.BAYAN_MAIL_USER
   const result=await mail.sendMail({from:user,to:user,subject:'بيان · ملخص الإدارة اليومي',text:report.message})
   if(result.accepted?.length!==1)throw Error()
   stage='confirm'
   if(!await record('sent'))throw Error()
   return reply(200,{status:'accepted'})
  }catch{
   // Never retry an ambiguous SMTP submission automatically.
   console.error('daily_report_failed',source,stage)
   return reply(503,{error:stage})
  }
 }
}
export default createReport()
