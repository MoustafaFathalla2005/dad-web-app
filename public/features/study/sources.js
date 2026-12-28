import {studyIndex} from './search.js'
export function research(groups){
 const indexes=groups.map(g=>({...g,find:studyIndex(g.rows)}))
 let last='',hits=[],offset=0
 return q=>{
  if(!/^(المزيد|كمل|تابع|غير كده)/.test(q)||!last){
   const term=/^(و|طيب|ليه|كيف|مثال|وضح|اشرح أكثر)/.test(q)?last+' '+q:q
   last=term.slice(-250)
   const sets=indexes.map(g=>g.find(last,9).filter(h=>h.score>.11).map(h=>({...h.item,source:g.name,score:h.score})))
   hits=[]
   for(let i=0;i<9;i++)hits.push(...sets.map(s=>s[i]).filter(Boolean).sort((a,b)=>b.score-a.score))
   offset=0
  }
  const result=hits.slice(offset,offset+Math.max(3,groups.length))
  offset+=result.length
  return result
 }
}
export function sources(anchor,title,rows,split){
 const box=document.createElement('details')
 box.className='studyNotebook'
 box.innerHTML='<summary>اسأل أكثر من مصدر</summary><p>الدرس الحالي ومعه حتى ٣ ملفات PDF أو TXT، كل ملف حتى ٣ ميجابايت. القراءة محلية وتنتهي بإغلاق الدرس. اختر الملفات معًا لاستبدال الاختيار السابق.</p><input type="file" accept=".pdf,.txt" multiple aria-label="مصادر إضافية"><p role="status"></p><div class="coachField"><input placeholder="اسأل أو اكتب المزيد" maxlength="160" aria-label="سؤال للمصادر"><button type="button">ابحث وقارن</button></div><div aria-live="polite"></div>'
 anchor.before(box)
 const [files,input]=box.querySelectorAll('input'),status=box.querySelector('[role=status]'),out=box.lastChild,b=box.querySelector('button')
 const main={name:title,rows}
 let ask=research([main])
 files.onchange=async()=>{
  out.replaceChildren();b.disabled=files.disabled=true
  const groups=[main]
  try{
   if(files.files.length>3)throw Error()
   for(const file of files.files){
    status.textContent='جارٍ قراءة '+file.name
    if(file.size>3000000)throw Error()
    let pages
    if(/\.txt$/i.test(file.name))pages=[{page:1,text:(await file.text()).slice(0,40000)}]
    else if(/\.pdf$/i.test(file.name)){
     const {lessonText}=await import('./lesson-text.js')
     const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(file)})
     pages=(await lessonText(data)).sources
    }else throw Error()
    const parts=split(pages)
    if(!parts.length)throw Error()
    groups.push({name:file.name,rows:parts})
   }
   status.textContent=groups.map(g=>g.name+' ('+g.rows.length+' مقطع)').join(' · ')
  }catch{groups.length=1;files.value='';status.textContent='راجع نوع الملفات وحجمها ووضوح النص. البحث الآن في الدرس فقط.'}
  finally{ask=research(groups);files.disabled=b.disabled=false}
 }
 b.onclick=()=>{
  const q=input.value.trim()
  if(!q)return
  const turn=document.createElement('article'),hits=ask(q)
  const label=document.createElement('strong');label.textContent=q;turn.append(label)
  for(const h of hits){
   const p=document.createElement('p'),cite=document.createElement('small')
   cite.textContent=h.source+' · ص '+h.page
   p.append(cite,document.createElement('br'),h.text);turn.append(p)
  }
  if(!hits.length)turn.append(' — لا يوجد مقتطف آخر مطابق. جرّب مصطلحًا من النص.')
  out.prepend(turn);if(out.children.length>5)out.lastChild.remove()
  input.value=''
 }
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();b.click()}}
}
