import {createHash} from 'node:crypto'
import {readdirSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
for(const root of ['api','public']){
 for(const file of readdirSync(root,{recursive:true}).filter(x=>x.endsWith('.js'))){
  execFileSync(process.execPath,['--check',root+'/'+file])
 }
}
for(const file of readFileSync('public/sw.js','utf8').split('self.addEventListener')[0].matchAll(/'\/([^']+)'/g)){
 assert(readFileSync('public/'+file[1]).length>0,file[1])
}
for(const asset of ['tashkil.onnx','nutq.onnx','ort.wasm.min.mjs','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm','mp3-encoder.js','mp3-license.txt']){
 const bytes=readFileSync('public/'+asset)
 assert(bytes.length>100,asset)
 if(asset.endsWith('.wasm'))assert.equal(bytes.readUInt32LE(0),0x6d736100)
 if(asset==='nutq.onnx')assert(bytes.length>20000000)
 if(asset==='tashkil.onnx')assert.equal(createHash('sha256').update(bytes).digest('hex'),'805294bbb161438f07c2764808e642a8e90ee216da4ef707444c254fc736fbd8')
}
const guide=readFileSync('public/guide.js','utf8')
const chapters=JSON.parse(guide.slice(guide.indexOf('['),guide.indexOf('\nconst pictures=')))
assert.equal(new Set(chapters.map(x=>x.id)).size,32)
for(const x of chapters){
 assert(x.quiz[x.answer]&&x.steps.length===4)
 assert(readFileSync('public/walk-'+x.img+'.png').length>100)
}
for(const asset of ['ocr-core.js','ocr-worker.js','ara.traineddata.gz','ocr-reader.js']){
 assert(readFileSync('public/'+asset).length>100)
}
const {desk}=await import('./api/_desk.js')
const {channelStats}=await import('./public/features/admissions/analytics.js')
const {drafts,passages}=await import('./public/features/study/tutor.js')
const {linkChannel}=await import('./api/_channels.js')
assert.throws(()=>desk({},'student',{action:'list'}))
assert.throws(()=>linkChannel({},{channel:'telegram',action:'pair'},'P:demo','F',0))
assert.equal(channelStats([{state:'confirmed'}])[0].ratio,100)
assert.equal(drafts(passages([{page:2,text:'العلم نور يضيء طريق المستقبل.'}]))[0].page,2)


for(const [name,expected] of Object.entries({
 'hear-decoder.onnx':'6c0c125986b007d2e3734bec84c18bda0152071b90b87fadac6d7764499927a0',
 'hear-encoder.onnx':'fd9d995b9dcb0520f0dbf6cf68651af639fc385f594d9d876e69ca2802dc438e',
 'hear-vocab.json':'26483b783447858db620f36fa055c19f545eaaae999478ff5bc5abb9dc6e2c17'
})){
 const raw=readFileSync('public/'+name)
 const bytes=name.endsWith('.json')?raw.toString('utf8').replaceAll('\r\n','\n'):raw
 assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,name)
}

console.log('Browser and API syntax and offline assets verified')
