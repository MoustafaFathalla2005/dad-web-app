// Basic container checks only. Not a malware scanner or a complete PDF parser.
export function validPdf(encoded){
 if(typeof encoded!=='string'||encoded.length>4000000||!encoded.startsWith('JVBERi0'))return false
 const bytes=Buffer.from(encoded,'base64')
 if(bytes.toString('base64')!==encoded)return false
 return validPdfBytes(bytes)
}

export function validPdfBytes(bytes){
 if(!/^%PDF-(1\.[0-7]|2\.0)\s/u.test(bytes.subarray(0,12).toString('latin1')))return false
 const tail=bytes.subarray(-2048).toString('latin1')
 const pointer=tail.match(/startxref\s+(\d{1,9})\s+%%EOF[\s\0]*$/u)
 if(!pointer||Number(pointer[1])>=bytes.length)return false
 const at=Number(pointer[1])
 const header=bytes.subarray(at,at+1024).toString('latin1')
 if(!/^xref\s+\d+\s+\d+\s/u.test(header)&&!/^\d+\s+\d+\s+obj\s*<<[^>]*\/Type\s*\/XRef\b/u.test(header))return false
 return passivePdfPart(bytes)
}
export function passivePdfPart(bytes){
 const text=bytes.toString('latin1').replace(/#([\da-f]{2})/gi,(_,hex)=>String.fromCharCode(parseInt(hex,16)))
 return !/\/(?:JavaScript|JS|Launch|EmbeddedFile|RichMedia|SubmitForm|ImportData|GoToR|GoToE|XFA|Encrypt)\b/.test(text)
}
