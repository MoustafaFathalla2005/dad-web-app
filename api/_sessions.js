import {createHmac,timingSafeEqual} from 'node:crypto'

// Only page-bound cookies change keys. Invitations, QR and upload receipts keep their own lifetimes.
export function sessionSigner(env,binding){
 const slot=env.BAYAN_SESSION_V2
 if(slot&&!/^\d{13}:[a-f0-9]{64}$/.test(slot))throw Error('invalid session configuration')
 const [cutover,secret]=slot?slot.split(':'):[0,env.BAYAN_SECRET]
 const sign=(value,key)=>createHmac('sha256',key).update(value+'.'+binding).digest('hex')
 return {
  issue:value=>sign(value,secret),
  valid(user,until,sig,now=Date.now()){
   if(!user||Number(until)<=now||!/^\d{13}$/.test(until)||!/^[a-f0-9]{64}$/.test(sig))return false
   const matches=key=>timingSafeEqual(Buffer.from(sig),Buffer.from(sign(user+'.'+until,key)))
   if(matches(secret))return true
   return !!slot&&Number(until)<=Number(cutover)+28800000&&matches(env.BAYAN_SECRET)
  }
 }
}
