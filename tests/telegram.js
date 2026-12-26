import test from 'node:test'
import assert from 'node:assert/strict'
import {webhook,flushTelegram} from '../api/_telegram.js'
test('Telegram private commands, webhook authentication, replay and scoped replies',async()=>{
 const secret='a'.repeat(64),sent=[],seen=new Set()
 const run=webhook({VERCEL_ENV:'production',BAYAN_TG_TOKEN:'fake',BAYAN_TG_HOOK:secret},async (b,id)=>{
  if(seen.has(id))return {duplicate:true}
  seen.add(id)
  return {out:[{target:'other',message:'private'},{target:b.sender,message:'ok'}]}
 },async item=>{sent.push(item);return true})
 const res={setHeader(){},status(n){return {end:()=>n}}}
 const req={method:'POST',headers:{},body:{update_id:5,message:{from:{id:123456},chat:{id:123456,type:'group'},text:'/status'}}}
 assert.equal(await run(req,res),403)
 req.headers['x-telegram-bot-api-secret-token']=secret
 await run(req,res)
 assert.equal(seen.size,0)
 req.body.message.chat.type='private'
 await run(req,res);await run(req,res)
 assert.deepEqual(sent,[{target:'123456',message:'ok'}])
})
test('Only accepted Telegram receipts are confirmed',async()=>{
 const calls=[]
 await flushTelegram(async x=>{calls.push(x.text);return {out:[{receipt:'a'},{receipt:'b'}]}},async x=>x.receipt==='a')
 assert.deepEqual(calls,['','a'])
})
