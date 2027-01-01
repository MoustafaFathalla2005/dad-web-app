import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {zipSync} from 'fflate'
import {inspectUpload} from '../api/_scan.js'
import {preparePart,checkedMaterial} from '../api/_books.js'

const marker='BAYAN-SCANNER-SELF-TEST-1B82C644'
test('Attachment rules block inert self-test and release ordinary content concurrently',async()=>{
 const results=await Promise.allSettled(['درس اليوم',marker,'علوم'].map(s=>inspectUpload(Buffer.from(s))))
 assert.deepEqual(results.map(x=>x.status),['fulfilled','rejected','fulfilled'])
 assert.match(results[1].reason.message,/قبول المرفق/)
})
test('A missing engine refuses the upload instead of succeeding',()=>{
 const url=new URL('../api/_scan.js',import.meta.url).href
 const result=spawnSync(process.execPath,['--input-type=module','-e',`
 import {inspectUpload,unavailable} from '${url}'
 try{await inspectUpload(Buffer.from('sample'));process.exitCode=1}
 catch(e){if(e.message!==unavailable)process.exitCode=2}`],{cwd:tmpdir()})
 assert.equal(result.status,0)
})
async function material(bytes,ext){
 const file={upload:crypto.randomUUID(),ext,bytes:bytes.length,parts:[]},map=new Map(),sign=s=>s
 for(let i=0;i<bytes.length;i+=2400000){
  const chunk=bytes.subarray(i,i+2400000)
  await inspectUpload(chunk)
  const data=chunk.toString('base64')
  const part=preparePart({file,index:file.parts.length,data},sign)
  map.set(part.id,data);file.parts.push(part)
 }
 return checkedMaterial(file,sign,id=>map.get(id))
}
test('Inspect decompressed Office content and reject failed integrity checks',async()=>{
 const raw=Buffer.from(zipSync({'[Content_Types].xml':Buffer.from('types'),'word/document.xml':Buffer.from('study '.repeat(200)+marker)}))
 assert.ok(!raw.includes(Buffer.from(marker)))
 await assert.rejects(material(raw,'docx'),/قبول المرفق/)
 const clean=Buffer.from(zipSync({'[Content_Types].xml':Buffer.from('types'),'word/document.xml':Buffer.from('text')}))
 assert.equal((await material(clean,'docx')).ext,'docx')
 clean[clean.indexOf(Buffer.from('504b0102','hex'))+16]^=1
 await assert.rejects(material(clean,'docx'))
})
test('Full PDF scan catches a harmless marker split across two signed parts',async()=>{
 const raw=Buffer.alloc(2410000,32)
 raw.write('%PDF-1.7\n');raw.write('xref\n0 1\n',2400100);raw.write('startxref\n2400100\n%%EOF',2409970)
 raw.write(marker,2399991)
 await assert.rejects(material(raw,'pdf'),/قبول المرفق/)
})
