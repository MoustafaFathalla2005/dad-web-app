import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {PNG} from 'pngjs'
import jsQR from 'jsqr'
import {URI} from 'otpauth'
import handler,{useLocal} from '../api/school.js'
test('opt-in admin confirmation and single-use recovery against an in-memory school',async()=>{
 const db=new DatabaseSync(':memory:')
 db.exec("create table school(id integer primary key,v integer,body text);insert into school values(1,0,'')")
 useLocal(db)
 const temp=randomBytes(20).toString('hex')
 process.env.BAYAN_TEACHER_HASH=createHash('sha256').update(temp).digest('hex')
 process.env.BAYAN_SECRET=randomBytes(32).toString('hex')
 process.env.BAYAN_VAULT_KEY=randomBytes(32).toString('hex')
 const page=randomBytes(32).toString('hex')
 const login={username:'Moustafa Fathalla',role:'T',code:temp}
 let cookie=''
 async function post(op,data={},status=200,extra={}){
  let value
  const res={setHeader(k,v){if(k==='Set-Cookie')cookie=v.split(';')[0]},end(v){value=JSON.parse(v)}}
  await handler({method:'POST',headers:{cookie,'content-type':'application/json','x-bayan':'1','x-bayan-page':page,...extra},socket:{remoteAddress:'local'},body:{op,...data}},res)
  assert.equal(res.statusCode,status,op)
  return value
 }
 assert.equal((await post('login',login)).security.enabled,false)
 assert.equal((await post('scanHealth')).ready,true)
 // Inert scanner marker: exercise the same server gate as the browser without real files.
 const marker=Buffer.from('BAYAN-SCANNER-SELF-TEST-1B82C644')
 const bytes=Buffer.concat([Buffer.from('ffd8ff','hex'),marker,Buffer.from('ffd9','hex')])
 const file={ext:'jpg',bytes:bytes.length,upload:crypto.randomUUID()}
 const count=()=>db.prepare('select count(*) as n from files').get().n
 const initial=count()
 const blocked=await post('materialPart',{file,index:0,data:bytes.toString('base64')},400)
 assert.ok(blocked.error&&!blocked.receipt)
 const png=new PNG({width:96,height:96})
 const logo=Buffer.concat([PNG.sync.write(png).subarray(0,-12),marker,PNG.sync.write(png).subarray(-12)])
 await post('identity',{identity:{scheme:'jade',logo:'data:image/png;base64,'+logo.toString('base64')}},400)
 const pdf=Buffer.from('%PDF-1.4\nxref\n0 1\n'+marker.toString()+'\nstartxref\n9\n%%EOF')
 const refusal=await post('lesson',{title:'Test',g:0,data:pdf.toString('base64')},400)
 assert.match(refusal.error,/فحص الحماية/)
 assert.equal(count(),initial)
 await post('state',{},403,{origin:'null'})
 await post('state',{},403,{host:'school.test',origin:'https://elsewhere.test'})
 await post('state',{},403,{'x-bayan':''})
 await post('state',{},403,{'content-type':'text/plain'})
 await post('state',{},200,{'content-type':'application/json; charset=UTF-8'})
 await post('state',{},200,{host:'school.test',origin:'https://school.test'})
 const report=await post('automation',{action:'rotate',old:temp})
 await post('digest',{},403)
 const summary=await post('digest',{},200,{'x-bayan-report':report.key})
 assert.equal(summary.stats.bookings,0)
 assert(!summary.message.includes(login.username))
 await post('automation',{action:'disable',old:temp})
 await post('digest',{},403,{'x-bayan-report':report.key})
 const relay=await post('automation',{action:'relay',old:temp,telegram:'samplebot'})
 const headers={'x-bayan-relay':relay.relay}
 const channel='telegram'
 const pairing=await post('channels',{action:'pair',channel})
 const inbound={channel,action:'receive',sender:'12345678',text:pairing.code}
 await post('channelRelay',inbound,403)
 assert.equal((await post('channelRelay',inbound,200,headers)).out.length,1)
 assert.equal((await post('channelRelay',inbound,200,headers)).out.length,0)
 assert((await post('channels',{action:'list'})).channels[0].linked)
 assert.equal((await post('channelRelay',{...inbound,text:'إيقاف'},200,headers)).out.length,1)
 assert(!(await post('channels',{action:'list'})).channels[0].linked)
 const setup=await post('mfaSetup',{old:temp})
 const image=PNG.sync.read(Buffer.from(setup.image.split(',')[1],'base64'))
 const sample=URI.parse(jsQR(new Uint8ClampedArray(image.data),image.width,image.height).data)
 const result=await post('mfaConfirm',{ticket:setup.ticket,otp:sample.generate()})
 assert.equal(result.recovery.length,8)
 await post('login',login,401)
 const after=await post('login',{...login,otp:result.recovery[0]})
 assert.equal(after.security.remaining,7)
 assert.equal(after.security.enabled,true)
 await post('logout')
 await post('login',{...login,otp:result.recovery[0]},401)
 await post('login',{...login,otp:result.recovery[1]})
 await post('mfaOff',{old:temp,otp:result.recovery[2]})
 assert.equal((await post('login',login)).security.enabled,false)
 const previous=cookie
 const next=await post('login',login)
 const active=cookie
 const old=next.security.sessions.find(x=>!x.current)
 await post('endSession',{expires:old.until})
 cookie=previous
 await post('state',{},401)
 cookie=active
 await post('state')
 await post('revokeAdmin',{old:temp})
 assert.equal((await post('state',{},401)).login,true)
 db.close()
})
