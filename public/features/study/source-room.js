import {grades} from '../../core.js'
import {studyIndex,excerpts} from './search.js'
import {catalog} from './egypt.js'

export function reader(rows){
 const search=studyIndex(rows.map(r=>({...r,title:'',text:r.text.slice(0,10000)})),{trigrams:false})
 return query=>{
  const page=search(query,1)[0]
  if(!page||page.score<.075)return null
  return {text:excerpts('',page.item.text,query,2).join(' ').slice(0,460),page:page.item.page}
 }
}

export function sourceRoom(box,lessons,{grade,call,resources=[],term=1},valid,changed){
 const node=document.createElement('details')
 node.innerHTML=`<summary>اسأل كتابك أو ملف الدرس</summary>
 <p>كتب الوزارة · ٢٠٢٦–٢٠٢٧</p>
 <label>الفصل الدراسي<select aria-label="الفصل الدراسي"><option value="1">الأول</option><option value="2">الثاني</option></select></label>
 <select aria-label="الصف الدراسي"></select><select aria-label="كتاب الوزارة"></select>
 <a target="_blank" rel="noopener noreferrer">افتح الكتاب لتنزيله من الوزارة ↗</a>
 <p>اختر ملف الكتاب بعد تنزيله أو استخدم درسًا متاحًا لك. القراءة تتم على جهازك فقط.</p>
 <label>المصدر<select></select></label>
 <input type="file" accept="application/pdf" aria-label="ملف الكتاب">
 <label>ابدأ من صفحة PDF رقم<input type="number" min="1" value="1"></label>
 <label>نطاق البحث<select aria-label="نطاق البحث"><option value="part">٢٥ صفحة</option><option value="all">فهرسة من الصفحة المختارة حتى نهاية الكتاب</option></select></label>
 <small>الفهرسة في الذاكرة حتى فصل الملف. الحد ٥٠٠ صفحة أو مليون ونصف حرف، منها ٥ صور بحد أقصى. للهواتف الضعيفة اختر ٢٥ صفحة.</small>
 <div class="actions"><button>اقرأ الصفحات</button><button>فصل الملف</button></div>`
 const note=document.createElement('small')
 note.setAttribute('aria-live','polite')
 box.querySelector('form').after(node,note)
 const [semester,level,book,source,range]=node.querySelectorAll('select'),[input,start]=node.querySelectorAll('input')
 const [load,clear]=node.querySelectorAll('button'),link=node.querySelector('a')
 grades.forEach((g,i)=>level.add(new Option(g,i)))
 level.value=String(grade??0)
 level.onchange=()=>{
  book.replaceChildren(...catalog.filter(([g])=>g===Number(level.value)).map(([,name,url])=>new Option(name,url)))
  book.onchange()
 }
 book.onchange=()=>{link.href=book.value}
 level.onchange()
 let choices=[]
 semester.value=String(term)
 const populate=()=>{
  const second=semester.value==='2'
  book.hidden=second
  link.href=second?'https://studentbooks.moe.gov.eg/Books/':book.value
  link.textContent=second?'راجع الوزارة · الترم الثاني غير مدرج حاليًا ↗':'افتح الكتاب لتنزيله من الوزارة ↗'
  choices=[...lessons.filter(l=>l.pdf).map(l=>({title:'درس · '+l.title,lesson:l.id})),...resources.filter(x=>x.term===Number(semester.value))]
  source.replaceChildren()
 source.add(new Option('ملف من جهازي',''))
 choices.forEach((item,i)=>source.add(new Option(item.title,i)))
 }
 populate()
 let epoch=0
 const reset=()=>{epoch++;load.disabled=false;note.textContent='';changed(null)}
 clear.onclick=()=>{input.value='';reset()}
 source.onchange=()=>{input.hidden=source.value!=='';clear.onclick()}
 input.onchange=start.onchange=range.onchange=reset
 semester.onchange=()=>{populate();source.onchange()}
 const changeGrade=level.onchange
 level.onchange=()=>{changeGrade();populate();source.onchange()}
 book.onchange=()=>{link.href=book.value;clear.onclick()}
 load.onclick=async()=>{
  reset()
  const id=epoch,item=choices[source.value],first=Number(start.value)
  load.disabled=true;note.textContent='جارٍ قراءة الصفحات…'
  try{
   let file=input.files[0]
   if(item&&!item.lesson){
    const {materialBlob}=await import('./uploads.js')
    file=await materialBlob(item,call,()=>{})
   }
   if(!item&&!file)throw Error('اختر ملفًا أولًا')
   if(file?.size>160*1024*1024)throw Error('جرّب جزءًا أصغر من ١٦٠ ميجابايت')
   const data=item?.lesson?(await call({op:'pdf',lesson:item.lesson})).data:new Uint8Array(await file.arrayBuffer())
   if(!valid()||id!==epoch)return
   const {lessonText}=await import('./lesson-text.js')
   const parsed=await lessonText(data,first,{
    whole:range.value==='all',active:()=>valid()&&id===epoch,
    report:(i,n)=>{note.textContent='فهرسة الصفحة '+i+' من '+n}
   })
   if(!valid()||id!==epoch)return
   const name=item?.title||file.name
   const rows=parsed.sources.filter(r=>r.text.trim())
   if(!rows.length)throw Error('لم أجد نصًا قابلًا للقراءة')
   changed({name,search:reader(rows)})
   note.textContent=name+' · قرأت '+rows.length+' صفحة نصية ضمن '+first+'–'+(first+parsed.pages-1)+' من '+parsed.total+' · اسأل عن فكرة ثم قل «اختبرني». افصل الملف للعودة إلى المكتبة.'
  }catch(e){if(id===epoch&&valid())note.textContent='تعذّرت القراءة. راجع رقم الصفحة وملف PDF. '+e.message.slice(0,90)}
  finally{if(id===epoch)load.disabled=false}
 }
 return clear.onclick
}
