import {readFileSync} from 'node:fs'
import {randomUUID,createHash,randomBytes} from 'node:crypto'
import {createServer,request,Agent} from 'node:http'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const handler=(await import(pathToFileURL(process.cwd()+'/api/school.js'))).default
import {fork} from 'node:child_process'
const child=process.argv.includes('--child')
// The traffic generator needs no database runtime.
const db=child?null:new (await import('@electric-sql/pglite')).PGlite()
const sql=n=>readFileSync('supabase/'+n+'.sql','utf8')
for(const k of ['KEY','SECRET','DATABASE_SECRET','TEACHER_HASH','VAULT_KEY'])process.env['BAYAN_'+k]=randomBytes(32).toString('hex')
let users=Array.from({length:600},(_,i)=>({username:'pupil'+i,code:randomUUID(),id:randomUUID(),g:Math.floor(i/50)}))
if(!child){
const data={students:users.map(({code,...s})=>({...s,hash:createHash('sha256').update(code).digest('hex'),work:{['e'+s.g]:{start:Date.now()}},days:{},fees:{}})),lessons:[],events:[],exams:Array.from({length:12},(_,g)=>({g,id:'e'+g,title:'test',minutes:30,q:[{text:'Q',options:[]}]}))}
await db.exec('create role anon;create role authenticated;create role service_role bypassrls;'+sql('001_bayan')+sql('002_files')+sql('003_server_access').replace('__SERVER_DIGEST__',createHash('sha256').update(process.env.BAYAN_DATABASE_SECRET).digest('hex')))
await db.query('update bayan_private.school set body=$1',[JSON.stringify(data)])
await db.exec(sql('004_recovery')+'begin;'+sql('006_split')+'commit;'+sql('007_attempts')+sql('009_parallel')+sql('010_light_reads')+sql('011_admissions')+sql('013_personal_menu')+sql('014_notification_dismissals')+sql('016_daily_mail')+sql('017_request_windows')+'set role anon;')
await db.query("select set_config('request.headers',$1,false)",[JSON.stringify({'x-bayan-db':process.env.BAYAN_DATABASE_SECRET})])
let reads=0
globalThis.fetch=async(url,opts)=>{
 assert.equal(opts.headers['x-bayan-db'],process.env.BAYAN_DATABASE_SECRET)
 const rpc=url.split('/').pop(),input=JSON.parse(opts.body)
 assert(['bayan_read','bayan_attempt','bayan_save_answer','bayan_check_window'].includes(rpc))
 if(rpc==='bayan_read')reads++
 const args=Object.keys(input).map((k,i)=>k+'=> $'+(i+1)).join(',')
 const values=Object.values(input).map(x=>Array.isArray(x)?JSON.stringify(x):x)
 return Response.json((await db.query('select public.'+rpc+'('+args+') value',values)).rows[0].value)
}
let loginHeap=0,logins=0
const server=createServer(async(req,res)=>{
 if(req.url==='/warm')return res.end('ready')
 let body=''
 for await(const chunk of req)body+=chunk
 req.body=JSON.parse(body)
 await handler(req,res)
 if(req.body.op==='login'){
  loginHeap=Math.max(loginHeap,process.memoryUsage().heapUsed)
  if(++logins===600)console.log('METRIC loginHeap='+Math.ceil(loginHeap/1048576)+'MiB loginRSS='+Math.ceil(process.resourceUsage().maxRSS/1024)+'MiB')
 }
})
await new Promise(r=>server.listen(0,'127.0.0.1',1024,r))
const port=server.address().port
const proc=fork(new URL(import.meta.url),['--child'])
proc.send({users,port})
try{
 const [status]=await new Promise(r=>proc.on('exit',(...args)=>r(args)))
 assert.equal(status,0,'Load client exited before the final checks: '+status)
 console.log('METRIC schoolReads='+reads)
 assert(reads>0&&reads<600)
 const saved=JSON.parse((await db.query("select public.bayan_read()->>'body' b")).rows[0].b)
 saved.students.forEach(s=>assert.equal(s.work['e'+s.g].draft[0],s.username))
 console.log('All 600 answers matched')
 await db.exec("reset role;update bayan_private.work set item=jsonb_set(item,'{start}','1')")
 const t=performance.now()
 assert.equal((await db.query('select bayan_private.finish_due() n')).rows[0].n,600)
 console.log('METRIC finalize600='+Math.round(performance.now()-t)+'ms peakServer='+Math.round(process.resourceUsage().maxRSS/1024)+'MiB')
 assert.equal((await db.query("select count(*)::int n from bayan_private.work w join bayan_private.students s on s.id=w.student where w.item->'answers'->>0=s.item->>'username' and w.item->>'auto'='true'")).rows[0].n,600)
}finally{server.close();await db.close()}
}else{
 const msg=await new Promise(r=>process.once('message',r))
 users=msg.users.map(x=>({...x,binding:randomBytes(32).toString('hex')}))
 const port=msg.port
 const errors={}
 async function burst(op){
 const start=performance.now()
 let peak=0,active=0
 const results=await Promise.all(users.map(u=>new Promise(resolve=>{
  const t=performance.now()
  peak=Math.max(peak,++active)
  const req=request({host:'127.0.0.1',port,agent:false,method:'POST',path:'/api/school',headers:{'content-type':'application/json','x-bayan':'1','x-bayan-page':u.binding,cookie:u.cookie||''}},res=>{
   let s=''
   res.on('data',c=>s+=c)
   res.on('end',()=>{
    active--
    const d=JSON.parse(s)
    if(op==='login')u.cookie=res.headers['set-cookie']?.[0].split(';')[0]
    const ok=res.statusCode===200&&(op==='login'?u.cookie&&d.students.length===1&&d.students[0].id===u.id:d.saved)
    resolve({ok,ms:Math.round(performance.now()-t)})
   })
  })
  req.on('error',e=>{errors[e.code]=(errors[e.code]||0)+1;resolve({ok:false,ms:0})})
  req.end(JSON.stringify(op==='login'?{op,role:'S',username:u.username,code:u.code}:{op,exam:'e'+u.g,answers:[u.username]}))
 })))
 const ms=results.map(r=>r.ms).sort((a,b)=>a-b)
 console.log({op,errors,peak,ok:results.filter(r=>r.ok).length,ms:Math.round(performance.now()-start),p50:ms[299],p95:ms[569],over18s:ms.filter(n=>n>18000).length})
 console.log('METRIC '+op+' '+results.filter(r=>r.ok).length+'/600 p50='+ms[299]+' p95='+ms[569]+' max='+ms.at(-1)+'ms')
 assert(results.every(r=>r.ok))
}
 await burst('login')
 await burst('draft')
 // Repeat without re-authentication to exercise session reuse and idempotent saves.
 await burst('draft')
 process.disconnect()
}
