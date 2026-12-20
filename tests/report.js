import test from 'node:test'
import assert from 'node:assert/strict'
import {createReport} from '../api/report.js'
function fixture(){
 const env={VERCEL_ENV:'production',CRON_SECRET:'c'.repeat(40),BAYAN_LOCAL_REPORT:'l'.repeat(40),BAYAN_MAIL_USER:'admin@example.invalid'}
 const sent=[]
 let owner,confirmed=false
 const mail={verify:async()=>true,sendMail:async x=>{sent.push(x);return {accepted:[x.to]}}}
 const app=createReport({env,load:async()=>({message:'aggregate'}),connect:()=>mail,db:async(_,data)=>{
  if(data.action_in==='sent')return confirmed=data.source_in===owner
  if(owner)return false
  owner=data.source_in
  return true
 }})
 const run=(method='GET',key=method==='GET'?env.CRON_SECRET:env.BAYAN_LOCAL_REPORT,action='claim')=>
  app({method,headers:{authorization:'Bearer '+key},body:{action}},{setHeader(){},status(code){return {json:body=>({code,body})}}})
 return {env,run,sent,mail,confirmed:()=>confirmed}
}
test('Only the production scheduler can send a daily report, with no duplicate fallback',async()=>{
 const {env,run,sent,confirmed}=fixture()
 assert.equal((await run('GET','bad')).code,403)
 assert.equal((await run('POST',env.CRON_SECRET)).code,403)
 assert.equal((await run('GET',env.BAYAN_LOCAL_REPORT)).code,403)
 await Promise.all([run(),run(),run()])
 assert.equal(confirmed(),true)
 assert.deepEqual(sent.map(x=>x.to),[env.BAYAN_MAIL_USER])
 assert.deepEqual((await run('POST')).body,[])
 env.VERCEL_ENV='preview'
 assert.equal((await run()).code,403)
})
test('Failed cloud connection leaves the local fallback available',async()=>{
 const {run,mail,confirmed}=fixture()
 mail.verify=async()=>{throw Error()}
 assert.equal((await run()).code,503)
 assert.deepEqual((await run('POST')).body,[{message:'aggregate'}])
 assert.deepEqual((await run('POST')).body,[])
 await run('POST',undefined,'sent')
 assert.equal(confirmed(),true)
})
test('An uncertain SMTP acknowledgement does not trigger a duplicate',async()=>{
 const {run,mail,confirmed}=fixture()
 mail.sendMail=async()=>{throw Error()}
 assert.equal((await run()).code,503)
 assert.equal(confirmed(),false)
 assert.deepEqual((await run('POST')).body,[])
})
