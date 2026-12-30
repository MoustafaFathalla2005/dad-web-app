import test from 'node:test'
import assert from 'node:assert/strict'
import {validPdf} from '../api/_pdf.js'
test('Classroom PDF container checks size, end marker, references and active actions',()=>{
 const pack=s=>{
  const head='%PDF-1.7\n'+s+'\n'
  return Buffer.from(head+'xref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size 1 >>\nstartxref\n'+head.length+'\n%%EOF').toString('base64')
 }
 for(const name of ['/J#53','/GoToR','/Encrypt','/XFA','/EmbeddedFile'])assert(!validPdf(pack(name)))
 assert(!validPdf(Buffer.from('%PDF-1.7\nsample\nstartxref\n10\n%%EOF').toString('base64')))
 assert(validPdf(pack('sample')))
 assert(!validPdf(pack('/JavaScript')))
 assert(!validPdf(pack('sample').slice(0,-8)))
 assert(!validPdf(pack('a'.repeat(3000001))))
})
