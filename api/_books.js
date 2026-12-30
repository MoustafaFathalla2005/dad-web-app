import {validPdfBytes,passivePdfPart} from './_pdf.js'
const maxPart=2400000
const magic={pdf:'255044462d',pptx:'504b0304',docx:'504b0304',xlsx:'504b0304',jpg:'ffd8ff',jpeg:'ffd8ff',png:'89504e470d0a1a0a'}
function size(info,index){
 if(!info||!Object.hasOwn(magic,info.ext)||!Number.isInteger(info.bytes)||info.bytes<=0||info.bytes>30000000||
 !Number.isInteger(index)||index<0||index*maxPart>=info.bytes||!/^[a-f0-9-]{36}$/.test(info.upload))throw Error('راجع نوع وحجم الملف')
 return Math.min(maxPart,info.bytes-index*maxPart)
}
const stamp=(file,index,id)=>JSON.stringify(['library',file.upload,file.ext,file.bytes,index,id])
export function preparePart(b,sign){
 const bytes=size(b.file,b.index)
 if(typeof b.data!=='string'||b.data.length>3200000)throw Error('حجم الجزء غير مناسب')
 const raw=Buffer.from(b.data,'base64')
 if(raw.length!==bytes||raw.toString('base64')!==b.data||(!b.index&&!raw.subarray(0,8).toString('hex').startsWith(magic[b.file.ext])))throw Error('صيغة الملف لا تطابق امتداده')
 if(b.file.ext==='pdf'){
  const length=b.file.bytes
  const last=(b.index+1)*maxPart>=length
  if(length<=maxPart){
   if(!validPdfBytes(raw))throw Error('ملف PDF غير صالح أو غير مدعوم')
  }else{
   if(!b.index&&!/^%PDF-(1\.[0-7]|2\.0)\s/u.test(raw.subarray(0,12).toString('latin1')))throw Error('راجع إصدار PDF')
   if(!passivePdfPart(raw))throw Error('يجب اختيار PDF بدون إجراءات نشطة أو تشفير')
   // A short last part may split the trailer across two uploads.
   if(last&&raw.length>=2048){
    const pointer=raw.subarray(-2048).toString('latin1').match(/startxref\s+(\d{1,9})\s+%%EOF[\s\0]*$/u)
    if(!pointer||Number(pointer[1])>=length)throw Error('نهاية ملف PDF غير صالحة')
   }
  }
 }
 const id=crypto.randomUUID()
 return {id,receipt:sign(stamp(b.file,b.index,id))}
}
export function verifyFile(file,sign){
 size(file,0)
 if(!Array.isArray(file.parts)||file.parts.length!==Math.ceil(file.bytes/maxPart))throw Error('الرفع غير مكتمل')
 const parts=file.parts.map(({id,receipt},i)=>{
  if(typeof id!=='string'||receipt!==sign(stamp(file,i,id)))throw Error('أعد رفع الملف')
  return id
 })
 return {parts,ext:file.ext,bytes:file.bytes}
}
