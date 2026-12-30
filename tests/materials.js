import test from 'node:test'
import assert from 'node:assert/strict'
import {preparePart,verifyFile} from '../api/_books.js'
import {preview} from '../api/_preview.js'
import {view,act,markSeen,inbox,dismissNotice} from '../public/core.js'
import {booksPage} from '../public/features/study/books.js'
test('Library covers all grades and terms. Only admin can edit resources',()=>{
 for(let g=0;g<12;g++)for(const term of [1,2]){
  const html=booksPage({resources:[]},g,term)
  assert.match(html,/studentbooks.moe.gov.eg/)
  assert.doesNotMatch(html,/data-op="resource"/)
  assert.equal(booksPage({isAdmin:true},g,term).match(/data-op="resource"/g).length,3)
 }
 const {sandbox:d,user}=preview('S')
 const data={op:'resource',g:6,term:1,title:'Book',url:'https://example.org/'}
 for(const role of ['F','A',user])assert.throws(()=>act(d,role,data))
 act(d,'T',{...data,g:5})
 assert.equal(view(d,user).resources.length,0)
})
test('Book file manifest requires matching signed parts and a supported type',()=>{
 const sign=message=>'signed-'+message
 for(const ext of ['pptx','docx','xlsx','pdf']){
  const bytes=Buffer.from(ext==='pdf'?'%PDF-1.4\nxref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size 1 >>\nstartxref\n9\n%%EOF':'PK\x03\x04data')
  const file={upload:crypto.randomUUID(),bytes:bytes.length,ext}
  const part=preparePart({file,index:0,data:bytes.toString('base64')},sign)
  assert.deepEqual(verifyFile({...file,parts:[part]},sign).parts,[part.id])
  assert.throws(()=>verifyFile({...file,parts:[]},sign))
  assert.throws(()=>verifyFile({...file,bytes:bytes.length+1,parts:[part]},sign))
  assert.throws(()=>preparePart({file:{...file,ext:'exe'},index:0,data:bytes.toString('base64')},sign))
 }
})
test('Notification hiding persists for the reader only and duplicates collapse by event id',()=>{
 const {sandbox:d,user}=preview('S')
 const other=d.students[1].id
 const {seq}=inbox(d,user)[0]
 d.events.unshift({...d.events.find(x=>x.seq===seq)})
 assert.equal(inbox(d,user).filter(x=>x.seq===seq).length,1)
 markSeen(d,user,seq,true)
 assert.equal(inbox(d,user)[0].unread,false)
 markSeen(d,user,seq,'unread')
 assert.equal(inbox(d,user)[0].unread,true)
 markSeen(d,user,seq)
 markSeen(d,user,seq,'unread')
 assert.equal(inbox(JSON.parse(JSON.stringify(d)),user)[0].unread,true)
 markSeen(d,user,seq,true)
 assert.equal(inbox(d,user)[0].unread,false)
 dismissNotice(d,user,seq)
 assert(!inbox(JSON.parse(JSON.stringify(d)),user).some(x=>x.seq===seq))
 assert(inbox(d,other).some(x=>x.seq===seq))
 assert(inbox(d,'P:sample').some(x=>x.seq===seq))
 assert.throws(()=>dismissNotice(d,user,99999))
})

test('Book uploads reject active PDF actions in later parts and missing trailers',()=>{
 const raw=Buffer.alloc(4096,32)
 const file={ext:'pdf',bytes:2400000+raw.length,upload:crypto.randomUUID()}
 const check=()=>preparePart({file,index:1,data:raw.toString('base64')},s=>s)
 assert.throws(check)
 raw.write('startxref\n20000\n%%EOF',4000)
 assert.ok(check().receipt)
 raw.write('/JavaScript')
 assert.throws(check)
})

import {checkedMaterial} from '../api/_books.js'
import {zipSync} from 'fflate'
test('Complete material checks match Office types, reject macro entries and inspect PDF across boundaries',async()=>{
 async function inspect(raw,ext){
  const file={upload:crypto.randomUUID(),bytes:raw.length,ext,parts:[]},store=new Map(),sign=s=>s
  for(let i=0;i<raw.length;i+=2400000){
   const data=raw.subarray(i,i+2400000).toString('base64')
   const part=preparePart({file,index:file.parts.length,data},sign)
   store.set(part.id,data);file.parts.push(part)
  }
  return checkedMaterial(file,sign,id=>store.get(id))
 }
 const pack=extra=>Buffer.from(zipSync({'[Content_Types].xml':new Uint8Array(),'ppt/presentation.xml':new Uint8Array(),...extra}))
 assert.equal((await inspect(pack({}),'pptx')).ext,'pptx')
 await assert.rejects(inspect(pack({}),'docx'))
 await assert.rejects(inspect(pack({'ppt/vbaProject.bin':new Uint8Array()}),'pptx'))
 const raw=Buffer.alloc(2410000,32)
 raw.write('%PDF-1.7\n');raw.write('xref\n0 1\n',2400010);raw.write('startxref\n2400010\n%%EOF',2409970)
 assert.equal((await inspect(raw,'pdf')).parts.length,2)
 raw.write('/JavaScript',2399995)
 await assert.rejects(inspect(raw,'pdf'))
})
