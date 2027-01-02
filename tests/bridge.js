import {test} from 'node:test'
import assert from 'node:assert/strict'
import {routeMessages,timetable,linkChannel} from '../api/_channels.js'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('Cairo calendar, private times only, date rollover',()=>{
 const slots=['2026-12-31T20:00','2027-01-01T12:30','2026-12-31T23:45'].map(when=>({when,title:'PRIVATE',duration:45}))
 const now=Date.parse('2026-12-31T21:00Z')
 assert.match(timetable(slots,'اليوم',now),/23:45/)
 assert.doesNotMatch(timetable(slots,'اليوم',now),/PRIVATE|20:00|12:30/)
 assert.match(timetable(slots,'غدا',now),/12:30/)
 const db={channelConfig:{telegram:'test'}}
 const {code}=linkChannel(db,{action:'pair',channel:'telegram'},'pupil','',Date.now()+5000)
 const receive=(text,sender='12345')=>routeMessages(db,{action:'receive',channel:'telegram',sender,text},(_,x,s,m)=>{assert.equal(x.principal,'pupil');assert.equal(m,'slots');return []},()=> 'destination').out
 assert.equal(receive('مواعيدي').length,0)
 receive(code)
 assert.equal(receive('/today').length,1)
 assert.equal(receive('/today','54321').length,0)
 receive('/stop')
 assert.equal(receive('/today').length,0)
})
test('Sheet preview and Apps Script submission send only booking fields',()=>{
 const code=readFileSync('public/features/admissions/forms.js','utf8').replace(/^import .*$/gm,'').replaceAll('export ','')
 const {parseRows,formScript}=runInNewContext(code+'\n;({parseRows,formScript})')
 assert.equal(parseRows('طالب جديد\t١٠١٢٣٤٥٦٧٨')[0].phone,'01012345678')
 assert.throws(()=>parseRows('اسم,123'))
 assert.throws(()=>parseRows('طالب,01012345678\n'.repeat(9)))
 let body
 const run=runInNewContext(formScript('F',0,'Grade "test"')+'\nonBooking',{
  SpreadsheetApp:{openByUrl:()=>({getSheetByName:()=>({appendRow(){}})})},
  PropertiesService:{getUserProperties:()=>({getProperty(){}})},
  UrlFetchApp:{fetch:(url,x)=>{body=JSON.parse(x.payload);return {getResponseCode:()=>200,getContentText:()=>'{"received":true}'}}}
 })
 run({response:{getTimestamp:()=>0,getItemResponses:()=>['طالب','01012345678',['yes']].map(value=>({getResponse:()=>value}))}})
 assert.deepEqual(body,{op:'requestSeat',grade:0,owner:'F',firstName:'طالب',phone:'01012345678',time:'flexible',consent:true})
})
import {intent,weekly} from '../api/_bot.js'
import {acceptance} from '../api/_acceptance.js'
import {teamAdmissions} from '../api/_admissions.js'
test('Egyptian questions are reduced to intents before routing',()=>{
 for(const [text,expected] of [['عندي إيه بكرة؟','غدا'],['حصتي امتى','مواعيدي'],['النهاردة إيه؟','اليوم'],['الإمتحان امتى','/exams'],['فكّرني','/remind'],['وقف التذكير','/mute'],['ولادي','/week'],['123456','']])assert.equal(intent(text),expected)
})
test('Daily digest opt in, once per Cairo date, weekly summary without identity',()=>{
 const db={channelConfig:{telegram:'bot'}}
 const {code}=linkChannel(db,{action:'pair',channel:'telegram'},'P:a','',Date.now()+5000)
 const relay=(text)=>routeMessages(db,{action:text?'receive':'morning',text,sender:'12345',channel:'telegram'},()=>[{when:cairo(Date.now()+3600000),duration:30}],()=> '12345').out
 relay(code)
 assert.equal(relay().length,0)
 relay('/remind')
 assert.equal(relay().length,1)
 assert.equal(relay().length,0)
 const report=weekly([{name:'secret',attempts:[{at:Date.now()}],tasks:[]}],Date.now())
 assert.doesNotMatch(report,/secret/)
 assert.match(report,/منشورة 1/)
})
import {cairo} from '../api/_bot.js'
test('Admission contact details are admin only and invitation mail is production only',async()=>{
 const row={email:'example@example.org',photo:'file',name:'test'}
 for(const role of ['F','T']){
  const data=await teamAdmissions({op:'admissions'},role,{},async()=>[row],x=>x)
  assert.deepEqual(data.requests[0],role==='F'?{name:'test'}:row)
 }
 const env={BAYAN_MAIL_USER:'test',BAYAN_MAIL_PASSWORD:'fake'},ticket='a'.repeat(24)
 const connect=()=>({sendMail:async x=>({accepted:x.text.endsWith(ticket)?[x.to]:[]})})
 assert.equal(await acceptance(env,row.email,ticket,connect),false)
 assert.equal(await acceptance({...env,VERCEL_ENV:'production'},row.email,ticket,connect),true)
})
