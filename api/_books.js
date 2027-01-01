import {inspectUpload,inspectOfficeEntry} from './_scan.js'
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

// Signed chunks must also form one supported document before publication.
export async function checkedMaterial(file,sign,read){
 const saved=verifyFile(file,sign)
 const chunks=[]
 for(const [i,id] of saved.parts.entries()){
  const data=await read(id)
  if(typeof data!=='string')throw Error('جزء من الملف غير متاح')
  const bytes=Buffer.from(data,'base64')
  if(bytes.length!==size(file,i))throw Error('حجم الملف غير مطابق')
  chunks.push(bytes)
 }
 const raw=Buffer.concat(chunks)
 await inspectUpload(raw)
 const reject=()=>{throw Error('تعذر فحص الملف. استخدم نسخة سليمة بدون تشفير أو وحدات ماكرو')}
 if(saved.ext==='pdf'){
  if(!validPdfBytes(raw))reject()
 }else if(saved.ext==='png'){
  if(raw.toString('hex',0,8)!==magic.png||raw.subarray(-8).toString('hex')!=='49454e44ae426082')reject()
 }else if(['jpg','jpeg'].includes(saved.ext)){
  if(raw.subarray(-2).toString('hex')!=='ffd9')reject()
 }else{
  const end=raw.lastIndexOf(Buffer.from('504b0506','hex'))
  if(end<0||end+22>raw.length||end+22+raw.readUInt16LE(end+20)!==raw.length)reject()
  const count=raw.readUInt16LE(end+10),names=new Set()
  const directory=raw.readUInt32LE(end+16)
  let offset=directory,total=0
  if(count>5000||offset+raw.readUInt32LE(end+12)!==end)reject()
  for(let i=0;i<count;i++){
   if(offset+46>end||raw.readUInt32LE(offset)!==0x02014b50||raw.readUInt16LE(offset+8)&1)reject()
   total+=raw.readUInt32LE(offset+24)
   const length=raw.readUInt16LE(offset+28),name=raw.toString('utf8',offset+46,offset+46+length)
   const start=raw.readUInt32LE(offset+42)
   if(start+30+length>end||raw.readUInt32LE(start)!==0x04034b50||raw.readUInt16LE(start+6)&1||
      raw.readUInt16LE(start+26)!==length||raw.toString('utf8',start+30,start+30+length)!==name)reject()
   if(total>240000000||names.has(name)||/(^\/|\\|\.\.\/|\x00|vbaProject|activeX\/|\.(exe|dll|bat|cmd|js|ps1|vbs|scr|hta|msi)$)/i.test(name))reject()
   if(/(?:^|\/)(?:embeddings|macrosheets)\/|\.(?:com|lnk|wsf|jar|vbe|jse|xll|chm|iso|zip|rar|7z)$/i.test(name))reject()
   await inspectOfficeEntry(raw,offset,start,directory)
   names.add(name)
   offset+=46+length+raw.readUInt16LE(offset+30)+raw.readUInt16LE(offset+32)
  }
  if(offset!==end||!names.has('[Content_Types].xml')||!names.has({docx:'word/document.xml',pptx:'ppt/presentation.xml',xlsx:'xl/workbook.xml'}[saved.ext]))reject()
 }
 return saved
}
