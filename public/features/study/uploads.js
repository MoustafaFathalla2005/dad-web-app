import {grades} from '../../core.js'
const partSize=2400000
export function materialForm(modal,g,term,section){
 modal('إضافة مادة · '+grades[g],`<form id="resource"><label>العنوان<input name="title" maxlength="150" required placeholder="مثال · مذكرة النحو"></label>
 <label>القسم<select name="category">${['كتب المدرسة','الكتب الخارجية','المذكرات'].map((name,i)=>'<option value="'+i+'" '+(i===+section?'selected':'')+'>'+name+'</option>').join('')}</select></label>
 <label>الترم<select name="term"><option value="1">الترم الأول</option><option value="2" ${term===2?'selected':''}>الترم الثاني</option></select></label>
 <label>طريقة الإضافة<select id="materialType"><option value="link">رابط</option><option value="file">ملف من الجهاز</option></select></label>
 <div id="materialInput"></div><small>أضف مواد لديك حق مشاركتها. تظهر لكل الحسابات المخوّلة لهذا الصف.</small>
 <p role="status" id="partStatus"></p><button class="primary">إضافة للمكتبة</button></form>`)
 const type=document.querySelector('#materialType')
 type.onchange=()=>document.querySelector('#materialInput').innerHTML=type.value==='file'?'<label>ملف حتى ٣٠ ميجابايت<input name="material" type="file" required accept=".pdf,.pptx,.docx,.xlsx,.png,.jpg,.jpeg"></label><small>PDF · PowerPoint · Word · Excel · PNG · JPG</small><p class="scanInfo">يُفحص الملف قبل النشر. اختر نسخة بلا ماكرو أو برامج مضمّنة.</p>':'<label>رابط المادة<input dir="ltr" required type="url" name="url" pattern="https://.+" maxlength="1600" placeholder="https://"></label>'
 type.onchange()
}
const base64=blob=>new Promise((ok,fail)=>{
 const r=new FileReader()
 r.onload=()=>ok(r.result.split(',')[1])
 r.onerror=()=>fail(Error('تعذر قراءة الملف'))
 r.readAsDataURL(blob)
})
export async function prepareMaterial(b,call){
 b.term=Number(b.term)
 b.external=b.category==='1'
 b.notes=b.category==='2'
 const file=b.material
 delete b.material
 if(!file)return
 const ext=file.name.split('.').pop().toLowerCase()
 if(!file.size||file.size>30000000||!['pdf','pptx','docx','xlsx','png','jpg','jpeg'].includes(ext))throw Error('راجع امتداد الملف وحجمه. الحد الأقصى ٣٠ ميجابايت.')
 const info={ext,bytes:file.size,upload:crypto.randomUUID()}
 const parts=[],status=document.querySelector('#partStatus')
 for(let i=0;i<file.size;i+=partSize){
  if(!status.isConnected)throw Error('توقف الرفع')
  status.textContent='رفع وفحص الأجزاء · '+Math.round(i/file.size*100)+'٪'
  const data=await base64(file.slice(i,i+partSize))
  const part=await call({op:'materialPart',file:info,index:parts.length,data})
  if(!part.receipt)throw Error('لم يكتمل الرفع')
  parts.push(part)
 }
 if(!status.isConnected)throw Error('توقف الرفع')
 status.textContent='اكتمل الرفع · جارٍ فحص الملف كاملًا قبل النشر'
 b.file={...info,parts}
}
export async function materialBlob(item,call,notify){
 if(!item?.file)return
 const parts=[]
 for(let i=0;i<item.file.parts.length;i++){
  const result=await call({op:'readMaterial',item:item.id,index:i})
  if(!result.data)throw Error('تعذر تحميل الملف')
  parts.push(Uint8Array.from(atob(result.data),c=>c.charCodeAt(0)))
  if(item.file.parts.length>1)notify('تحميل · '+Math.round(parts.length/item.file.parts.length*100)+'٪')
 }
 const blob=new Blob(parts,{type:'application/octet-stream'})
 if(blob.size!==item.file.bytes)throw Error('الملف غير مكتمل')
 return blob
}
export async function downloadMaterial(item,call,notify){
 const blob=await materialBlob(item,call,notify)
 if(!blob)return
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download=item.title+'.'+item.file.ext
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
