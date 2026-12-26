import * as pgp from 'openpgp'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const folder=resolve('../Bayan-Backups')
mkdirSync(folder,{recursive:true})
function windows(mode,input){
 const code='Add-Type -AssemblyName System.Security;$b=[Convert]::FromBase64String([Console]::In.ReadToEnd());$r=[Security.Cryptography.ProtectedData]::'+mode+'($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser);[Console]::Write([Convert]::ToBase64String($r))'
 const output=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',code],{windowsHide:true,input:Buffer.from(input).toString('base64')})
 return Buffer.from(output.toString(),'base64')
}
const path=join(folder,'recovery.dpapi')
if(process.argv[2]==='init'){
 if(!existsSync(path)){
 const keys=await pgp.generateKey({type:'rsa',rsaBits:3072,userIDs:[{name:'Bayan recovery'}],format:'binary'})
 writeFileSync(path,windows('Protect',keys.privateKey),{flag:'wx'})
 }
 const key=await pgp.readPrivateKey({binaryKey:windows('Unprotect',readFileSync(path))})
 const data=Buffer.from(key.toPublic().write()).toString('base64')
 writeFileSync(join(folder,'public.b64'),data)
 console.log('Initialized encrypted backup folder')
}else if(process.argv[2]==='verify'){
 const name=process.argv[3]
 assert(/^bayan-[0-9-]+\.pgp$/.test(name))
 const key=await pgp.readPrivateKey({binaryKey:windows('Unprotect',readFileSync(path))})
 const message=await pgp.readMessage({binaryMessage:readFileSync(join(folder,name))})
 const {data}=await pgp.decrypt({message,decryptionKeys:key})
 const pack=JSON.parse(data)
 assert([undefined,2].includes(pack.format))
 if(pack.format===2){
  assert.equal(pack.fileCount,pack.files.length)
  for(const name of ['requests','menus']){
   assert.equal(createHash('sha256').update(pack[name]).digest('hex'),pack[name+'Digest'])
   const restored=JSON.parse(pack[name])
   assert(name==='requests'?Array.isArray(restored):restored&&typeof restored==='object'&&!Array.isArray(restored))
  }
  console.log('Admissions and menu preferences verified')
 }
 const db=new DatabaseSync(':memory:')
 db.exec('create table school(id integer primary key,v integer,body text);create table files(id text primary key,data text)')
 db.prepare('insert into school values(1,?,?)').run(pack.v,pack.body)
 for(const f of pack.files){
 assert.equal(createHash('sha256').update(f.data).digest('hex'),f.digest)
 db.prepare('insert into files values(?,?)').run(f.id,f.data)
 }
 const restored=db.prepare('select body from school').get().body
 assert.equal(createHash('sha256').update(restored).digest('hex'),pack.digest)
 assert(Array.isArray(JSON.parse(restored).students))
 console.log('Restored in isolation and verified, version',pack.v,'files',pack.files.length)
 db.close()
 if(pack.format===2)await (await import('./rehearse.mjs')).rehearse(pack)
}else throw Error('Use init or verify <backup.pgp>')
