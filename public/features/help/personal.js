import {groupsFor,ordered} from './menu.js'
import {accountGuide} from './navigation.js'
const fold=x=>x.trim().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[\u064B-\u065F]/g,'')
const $=s=>document.querySelector(s)

export function shortcuts({db,can,prefs,modal,commit,go}){
 const pages=accountGuide(db,can).pages
 const labels=new Map(pages.map(x=>[x.id,x.label]))
 const allowed=ids=>(ids||[]).filter(i=>labels.has(i))
 const groups=()=>db.guardian?[['متابعة الأبناء',0,ordered([...labels.keys()],prefs.pages)]]:groupsFor(db,can,prefs)
 const listing=()=>db.guardian?groups()[0][2]:[0,...groups().flatMap(x=>x[2])]
 const favorites=()=>allowed(prefs.favorites)
 const recent=()=>allowed(prefs.recent)
 function open(){
  modal('المفضلة والاختصارات',`<div class="personal"><input type="search" id="jumpSearch" placeholder="ابحث عن صفحة…" aria-label="بحث سريع"><div class="personalTools"><button id="arrange">ترتيب القائمة والمفضلة</button><button id="forget">مسح الأخيرة</button></div><div id="jumpList"></div><small role="status" id="jumpState"></small></div>`)
  const box=$('#jumpSearch'),list=$('#jumpList')
  const draw=()=>{
   const q=fold(box.value)
   const group=(title,ids)=>ids.length?'<h3>'+title+'</h3>'+ids.map(i=>{
    const star=favorites().includes(i)
    return `<div class="jumpRow"><button data-go="${i}">${labels.get(i)}</button><button data-star="${i}" aria-pressed="${star}" aria-label="${star?'حذف':'إضافة'} ${labels.get(i)} ${star?'من':'إلى'} المفضلة">${star?'★':'☆'}</button></div>`
   }).join(''):''
   $('#forget').hidden=!recent().length
   list.innerHTML=q?group('نتائج البحث',listing().filter(i=>fold(labels.get(i)).includes(q)))||'<p>لا توجد نتائج</p>':
    '<section class="starShelf">'+(group('★ المفضلة',favorites())||'<h3>★ المفضلة</h3><p>اضغط ☆ بجوار أي صفحة لتثبيتها هنا.</p>')+'</section>'+group('آخر الزيارات',recent().filter(i=>!favorites().includes(i)))+group('باقي الصفحات',listing().filter(i=>!favorites().includes(i)&&!recent().includes(i)))
  }
  draw()
  box.focus()
  box.oninput=draw
  box.onkeydown=e=>{
   const rows=[...list.querySelectorAll('[data-go]')]
   if(e.key==='Enter'||e.key==='ArrowDown'){e.preventDefault();if(e.key==='Enter')rows[0]?.click();else rows[0]?.focus()}
  }
  list.onkeydown=e=>{
   if(!['ArrowDown','ArrowUp'].includes(e.key))return
   const rows=[...list.querySelectorAll('[data-go]')]
   e.preventDefault()
   ;(rows[rows.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)]||box).focus()
  }
  const save=async patch=>{
   const el=$('#jumpState')
   el.textContent='جارٍ الحفظ…'
   const ok=commit(patch)
   draw()
   el.textContent=await ok?'تم الحفظ':'تعذر الحفظ على الحساب'
  }
  list.onclick=e=>{
   const {go:target,star}=e.target.dataset
   if(target!==undefined)return go(+target)
   if(star===undefined)return
   const ids=favorites(),i=+star
   save({favorites:ids.includes(i)?ids.filter(x=>x!==i):[...ids,i]})
   list.querySelector('[data-star="'+i+'"]')?.focus()
  }
  $('#forget').onclick=()=>save({recent:[]})
  $('#arrange').onclick=arrange
 }
 function arrange(){
  const sets=[['favorites','المفضلة',favorites(),labels]]
  const all=groups()
  if(all.length>1)sets.push(['order','الأقسام',all.map(x=>x[1]),new Map(all.map(x=>[x[1],x[0]]))])
  for(const [title,k,ids] of all)sets.push(['pages'+k,title,ids,labels])
  modal('ترتيب اختصاراتي','<div class="personal"><p>اسحب العنصر داخل مجموعته أو استخدم الأسهم، ثم احفظ.</p><div id="sortLists"></div><div class="personalTools"><button class="primary" id="sortSave">حفظ الترتيب</button><button id="sortBack">رجوع</button></div></div>')
  const host=$('#sortLists')
  let source
  const draw=()=>{
   host.innerHTML=sets.filter(x=>x[2].length>1).map(([key,title,ids,map])=>`<h3>${title}</h3><div data-set="${key}">${ids.map((i,n)=>`<div class="sortRow" draggable="true" data-index="${n}"><span aria-hidden="true">⠿</span><b>${map.get(i)}</b><button aria-label="رفع ${map.get(i)}" data-move="-1" ${n?'':'disabled'}>↑</button><button aria-label="خفض ${map.get(i)}" data-move="1" ${n===ids.length-1?'disabled':''}>↓</button></div>`).join('')}</div>`).join('')
  }
  function move(row,to){
   const key=row.parentElement.dataset.set
   const list=sets.find(s=>s[0]===key)[2]
   if(to<0||to>=list.length)return
   list.splice(to,0,...list.splice(+row.dataset.index,1))
   draw()
   host.querySelector('[data-set="'+key+'"] [data-index="'+to+'"] button:not(:disabled)')?.focus()
  }
  host.onclick=e=>{
   if(!e.target.dataset.move)return
   const row=e.target.closest('.sortRow')
   move(row,+row.dataset.index+Number(e.target.dataset.move))
  }
  host.ondragstart=e=>{source=e.target.closest('.sortRow');e.dataTransfer.setData('text/plain','move')}
  const target=e=>e.target.closest('.sortRow')
  host.ondragover=e=>{if(source&&target(e)?.parentElement===source.parentElement)e.preventDefault()}
  host.ondrop=e=>{
   e.preventDefault()
   if(source&&target(e)?.parentElement===source.parentElement)move(source,+target(e).dataset.index)
   source=null
  }
  host.ondragend=()=>{source=null}
  $('#sortBack').onclick=open
  $('#sortSave').onclick=async e=>{
   e.target.disabled=true
   const patch={favorites:sets[0][2],pages:sets.filter(s=>s[0].startsWith('pages')).flatMap(s=>s[2])}
   if(sets[1][0]==='order')patch.order=sets[1][2]
   if(await commit(patch)){if(host.isConnected)open()}
   else {e.target.disabled=false;if(host.isConnected)$('dialog .error').textContent='تعذر حفظ الترتيب، حاول مجددًا'}
  }
  draw()
 }
 open()
}
export function applyIdentity(identity){
 document.documentElement.dataset.scheme=identity?.scheme||'jade'
 for(const img of document.querySelectorAll('.brand img,.aboutTop strong img'))img.src=identity?.logo||'/dad.svg?v=2'
}
async function logoData(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>2097152)throw Error('اختر PNG أو JPG أو WebP بحد أقصى ٢ ميجابايت')
 const img=await createImageBitmap(file)
 try{
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const scale=96/Math.max(img.width,img.height),w=img.width*scale,h=img.height*scale
  canvas.getContext('2d').drawImage(img,(96-w)/2,(96-h)/2,w,h)
  const data=canvas.toDataURL('image/png')
  if(data.length>40000)throw Error('اختر شعارًا أبسط')
  return data
 }finally{img.close()}
}
export function identityEditor(identity,modal,save){
 const palettes=[['jade','يشم'],['blue','أزرق'],['plum','بنفسجي'],['umber','بنّي']]
 let logo=identity?.logo||''
 modal('هوية المنصة',`<div class="personal"><p>تظهر الألوان والشعار لكل الزوار والحسابات.</p><div class="palettes">${palettes.map(([k,name])=>`<label><input type="radio" name="scheme" value="${k}" ${k===(identity?.scheme||'jade')?'checked':''}><span data-tone="${k}"></span>${name}</label>`).join('')}</div><img id="logoPreview" width="78" height="78" alt="معاينة الشعار"><label>شعار المنصة · حتى ٢ ميجابايت<input type="file" id="newLogo" accept="image/png,image/jpeg,image/webp"></label><div class="personalTools"><button id="resetLogo">الشعار الأصلي</button><button class="primary" id="publishStyle">حفظ للجميع</button></div></div>`)
 const preview=$('#logoPreview'),file=$('#newLogo'),publish=$('#publishStyle')
 const show=()=>preview.src=logo||'/dad.svg?v=2'
 show()
 $('#resetLogo').onclick=()=>{file.value='';logo='';show()}
 file.onchange=async()=>{
  if(!file.files.length)return
  publish.disabled=file.disabled=$('#resetLogo').disabled=true
  const err=$('dialog .error')
  err.textContent=''
  try{logo=await logoData(file.files[0]);show()}catch(e){err.textContent=e.message;file.value=''}
  finally{publish.disabled=file.disabled=false;if(preview.isConnected)$('#resetLogo').disabled=false}
 }
 publish.onclick=async()=>{
  publish.disabled=true
  try{await save({logo,scheme:$('dialog [name=scheme]:checked').value})}
  catch(e){if(preview.isConnected)$('dialog .error').textContent=e.message}
  finally{publish.disabled=false}
 }
}