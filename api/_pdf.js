// Basic container checks only. Not a malware scanner or a complete PDF parser.
export function validPdf(encoded){
 if(typeof encoded!=='string'||encoded.length>4000000||!encoded.startsWith('JVBERi0'))return false
 const bytes=Buffer.from(encoded,'base64')
 if(bytes.toString('base64')!==encoded)return false
 if(!/^%PDF-(1\.[0-7]|2\.0)\s/u.test(bytes.subarray(0,12).toString('latin1')))return false
 const tail=bytes.subarray(-2048).toString('latin1')
 const pointer=tail.match(/startxref\s+(\d{1,9})\s+%%EOF[\s\0]*$/u)
 if(!pointer||Number(pointer[1])>=bytes.length)return false
 const text=bytes.toString('latin1').replace(/#([\da-f]{2})/gi,(_,hex)=>String.fromCharCode(parseInt(hex,16)))
 return !/\/(?:JavaScript|JS|Launch|EmbeddedFile|RichMedia|SubmitForm|ImportData)\b/.test(text)
}
