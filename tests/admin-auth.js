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
 async function post(op,data={},status=200){
  let value
  const res={setHeader(k,v){if(k==='Set-Cookie')cookie=v.split(';')[0]},end(v){value=JSON.parse(v)}}
  await handler({method:'POST',headers:{cookie,'content-type':'application/json','x-bayan':'1','x-bayan-page':page},socket:{remoteAddress:'local'},body:{op,...data}},res)
  assert.equal(res.statusCode,status,op)
  return value
 }
 assert.equal((await post('login',login)).security.enabled,false)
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
 await post('revokeAdmin',{old:temp})
 assert.equal((await post('state',{},401)).login,true)
 db.close()
})