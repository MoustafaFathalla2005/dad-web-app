import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {esc} from '../public/shared/html.js'
const config=JSON.parse(readFileSync('vercel.json','utf8'))
function headers(path){
 return Object.fromEntries(config.headers.find(row=>row.source===path).headers.map(h=>[h.key.toLowerCase(),h.value]))
}
test('Release policy keeps public files and API caching separate',()=>{
 const h=headers('/(.*)')
 assert.equal(h['x-content-type-options'],'nosniff')
 assert.match(h['content-security-policy'],/frame-ancestors 'none'/)
 assert.doesNotMatch(h['content-security-policy'],/unsafe-eval|unsafe-inline/)
 assert.match(h['permissions-policy'],/microphone=\(self\)/)
 assert.match(headers('/api/(.*)')['cache-control'],/no-store/)
 for(const entry of config.headers)for(const {key,value} of entry.headers){
  if(key.toLowerCase()==='access-control-allow-origin')assert.notEqual(value,'*')
 }
 for(const file of readdirSync('public',{recursive:true}))assert.doesNotMatch(file,/\.(local|sqlite|env|dpapi|pem|key|pgp|log)$|(^|[/\\])\.env/i)
})
test('Voice and OCR workers load only same-site WASM',()=>{
 for(const worker of ['voice','dictation','ocr']){
  const csp=headers('/'+worker+'-worker.js')['content-security-policy']
  assert.match(csp,/script-src 'self' 'wasm-unsafe-eval'/)
  assert.doesNotMatch(csp,/https?:|unsafe-inline/)
 }
})
test('Plain text is escaped for HTML display',()=>{
 assert.equal(esc('أ & <ب> "ج"'), 'أ &#38; &#60;ب&#62; &#34;ج&#34;')
})
