import http from 'node:http'
import fs from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import handler,{useLocal} from './api/school.js'
const staging=process.argv.includes('--staging')
if(staging){
 for(const k of Object.keys(process.env))if(k.startsWith('BAYAN_'))delete process.env[k]
 process.env.PORT='32777'
 fs.mkdirSync('.stage',{recursive:true})
}
const dataPath=name=>staging?'.stage/'+name:name
if(!staging&&fs.existsSync('.env.local'))process.loadEnvFile('.env.local')
if(!process.env.BAYAN_KEY){
 if(!fs.existsSync(dataPath('vault.local')))fs.writeFileSync(dataPath('vault.local'),randomBytes(32).toString('hex'),{mode:0o600})
 process.env.BAYAN_VAULT_KEY=fs.readFileSync(dataPath('vault.local'),'utf8').trim()
 const file=dataPath('teacher.local')
 if(!fs.existsSync(file))fs.writeFileSync(file,randomBytes(18).toString('base64url'),{mode:0o600})
 process.env.BAYAN_TEACHER_HASH=createHash('sha256').update(fs.readFileSync(file,'utf8').trim()).digest('hex')
 process.env.BAYAN_SECRET=randomBytes(32).toString('hex')
 let sql=new DatabaseSync(dataPath('bayan.sqlite'))
 sql.exec("PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS school(id INTEGER PRIMARY KEY,v INTEGER,body TEXT);INSERT OR IGNORE INTO school VALUES(1,0,'')")
 useLocal(sql)
}else if(!process.env.BAYAN_SECRET||!process.env.BAYAN_TEACHER_HASH)throw Error('Missing cloud configuration')
http.createServer(async(req,res)=>{
 try{
 let path=req.url.split('?')[0]
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 res.setHeader('Permissions-Policy','camera=(self), microphone=(self), geolocation=(), display-capture=()')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; media-src 'self' blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-src 'none'")
 if(path==='/arabic-worker.js'||path==='/tutor-worker.js')res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' https://huggingface.co https://*.hf.co https://*.huggingface.co; object-src 'none'")
 if(path==='/ocr-worker.js'||path==='/dictation-worker.js'||path==='/voice-worker.js')res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; object-src 'none'")
 if(path==='/api/school'){
 let body='';req.setEncoding('utf8');for await(let part of req){body+=part;if(body.length>4200000){res.writeHead(413).end();return}}
 req.body=JSON.parse(body||'{}');return handler(req,res)
 }
 if(path==='/')path='/index.html'
 if(['/qwen4.wasm','/ort-wasm-simd-threaded.jsep.mjs','/ort-wasm-simd-threaded.jsep.wasm','/hear-encoder.onnx','/hear-decoder.onnx','/hear-vocab.json','/tashkil.onnx','/nutq.onnx','/ort-wasm-simd-threaded.wasm','/ort.wasm.min.mjs','/ort-wasm-simd-threaded.mjs','/ort-license.txt','/nutq-license.txt','/nutq-notice.txt','/mp3-license.txt'].includes(path)){
  res.setHeader('Content-Type',({json:'application/json',wasm:'application/wasm',onnx:'application/octet-stream',mjs:'text/javascript',txt:'text/plain'})[path.split('.').pop()])
  return res.end(fs.readFileSync('public'+path))
 }
 if(path==='/ara.traineddata.gz'){res.setHeader('Content-Type','application/octet-stream');return res.end(fs.readFileSync('public'+path))}
 if(!/^\/features\/study\/sample-\d{1,2}\.mp3$/.test(path)&&!/^\/(?:(?:features\/(?:help|exams|community|study|admissions|experience)|shared)\/)?[a-zA-Z0-9.-]+\.(html|css|js|webmanifest|woff2|svg|ico|png)$/.test(path))throw Error()
 const data=fs.readFileSync('public'+path)
 res.setHeader('Content-Type',({mp3:'audio/mpeg',webmanifest:'application/manifest+json',html:'text/html',css:'text/css',js:'text/javascript',woff2:'font/woff2',svg:'image/svg+xml',ico:'image/x-icon',png:'image/png'})[path.split('.').pop()])
 res.end(data)
 }catch{res.writeHead(404).end()}
}).listen(Number(process.env.PORT||3211),'127.0.0.1',()=>console.log('http://127.0.0.1:'+(process.env.PORT||3211)))
