import test from 'node:test'
import assert from 'node:assert/strict'
import {validPdf} from '../api/_pdf.js'
test('Classroom PDF container checks size, end marker, references and active actions',()=>{
 const pack=s=>Buffer.from('%PDF-1.7\n'+s+'\nstartxref\n10\n%%EOF').toString('base64')
 assert(validPdf(pack('sample')))
 assert(!validPdf(pack('/JavaScript')))
 assert(!validPdf(pack('sample').slice(0,-8)))
 assert(!validPdf(pack('a'.repeat(3000001))))
})
