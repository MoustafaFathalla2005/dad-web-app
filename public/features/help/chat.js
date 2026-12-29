import {accountGuide} from './navigation.js'
import {paths} from './path.js'
import {book} from '../../guide.js'
import {studyIndex} from '../study/search.js'

const topics={wages:14,finance:5,training:0,automation:21,camera:3,alerts:0,menu:0,start:0,assistant:0,teacher:0,student:0,parents:0}
const aliases={students:'طالب طلبة تسجيل اضافة طالب',groups:'جروب مجموعة فصل',teachers:'مدرس جديد معلم',family:'ولي امر اب ابناء',bank:'بنك اسئلة',complaints:'شكوى تواصل',automation:'تنبيهات تيليجرام واتساب بريد تقارير',fees:'دفع فلوس تحصيل مصاريف إيصال',wages:'مرتب راتب أجر مدرس',leads:'حجز تسويق عميل',results:'نتيجتي درجاتي',homework:'اسلم واجبي تسليم',lessons:'شرح درس ملف صوت',attendance:'حاضر غياب غايب',exams:'امتحان اختبار',security:'باسورد تأمين'}
export function helpSearch(db,can){
 const {title,pages}=accountGuide(db,can)
 const docs=pages.map(p=>({...p,title:p.label,text:p.detail}))
 const lessons=pages.find(p=>p.id===4)
 if(lessons){
  docs.push({...lessons,key:'soundCheck',title:'تجربة الصوت والميكروفون',text:'الصوت النطق الإملاء التفريغ اختبار الجهاز مخارج الحروف التسجيل الميكروفون',detail:'في الدروس اضغط «اختبار الصوت والجهاز». اسمع الجملة، جرّب الإملاء ثم اختر حرفين وانطق الكلمة المطلوبة. انسخ الملخص من التقرير إن أردت. المقارنة تقديرية ولا تُحتسب درجات. المساعد يتوقّف أثناء الامتحان.'})
  docs.push({...lessons,key:'writePractice',title:'تدريب الكتابة',text:'الكتابة التعبير الإنشاء مسودة',detail:'من الدروس اختر «محادثة عربية» ثم «تدريب كتابة». اكتب محاولتك، اضغط «راجع النص» ثم طوّرها بالتلميح. راجع المعنى مع معلمك وانسخ مسودتك قبل الإغلاق.'})
 }
 const limited=!db.isAdmin&&db.office
 for(const x of book){
  const id=topics[x.id]??paths.indexOf(x.id)
  const page=pages.find(p=>p.id===id)
  if(!page||!(x.role==='الكل'||x.role.includes(title)||db.isAdmin))continue
  if(limited&&(x.id==='students'&&limited.accounts!==2||x.id==='fees'&&limited.fees!==2)){
   docs.push({...page,key:x.id,title:x.title,text:aliases[x.id]+' '+page.detail})
   continue
  }
  docs.push({...page,key:x.id,title:x.title,text:[aliases[x.id],x.intro,...x.steps,x.tip].join(' '),steps:x.steps,detail:x.intro,tip:x.tip})
 }
 const find=studyIndex(docs)
 const quick=studyIndex(docs.map(d=>({...d,text:aliases[d.key]||d.label})))
 return (q,current)=>{
  if(!q.trim())return docs.filter(d=>d.id===current).slice(0,3)
  const intent=[[/ميكروفون|ميكرفون|مخارج|اختبار الصوت|تجربة الصوت|الإملاء|الاملاء/,'soundCheck'],[/تدريب (ال)?كتاب|تعبير|مسود[ةه]/,'writePractice'],[/مرتب|مرتبات|راتب|أجر|اجور|أجور/,'wages'],[/حجز|احجز|انضمام/,'leads'],[/(اضيف|تسجيل|إضافة|سجل).*?(طالب|طلبة)/,'students'],[/تحصيل|خصم|قسط/,'fees'],[/ربح|المصروفات/,'finance']].find(([re])=>re.test(q))
  const best=docs.find(d=>d.key&&d.key===intent?.[1])
  const hits=quick(q,5).filter(x=>x.score>=.18).concat(find(q,8).filter(x=>x.score>=.1))
  if(best)hits.unshift({item:best})
  return [...new Map(hits.map(x=>[x.item.title,x.item])).values()].slice(0,3)
 }
}
export function helpChat(modal,db,can,page,dlg,navigate){
 const find=helpSearch(db,can)
 modal('اسأل بيان','<p>اسأل عن خطوات المنصة. للشرح والأسئلة الدراسية افتح المعلّم داخل الدرس.</p><div class="coachField"><input maxlength="180" aria-label="سؤال عن المنصة" placeholder="أعمل إيه في الصفحة دي؟"><button type="button" class="primary">اسأل</button></div><div class="bayanChat" aria-live="polite"></div>')
 const area=dlg.querySelector('.bayanChat'),input=dlg.querySelector('.coachField input')
 function add(root,tag,text){
  const el=document.createElement(tag);el.textContent=text;root.append(el);return el
 }
 function answer(q){
  const hits=find(q,page)
  const turn=add(area,'article','')
  add(turn,'strong',q||'في الصفحة دي')
  if(!hits.length)add(turn,'p','ما لقيتش إجابة واضحة في دليل حسابك. جرّب اسم الصفحة أو المهمة.')
  for(const [i,h] of hits.entries()){
   const d=add(turn,'details','');d.open=i===0
   add(d,'summary',h.title);add(d,'p',h.detail)
   if(h.steps){
    const ol=add(d,'ol','')
    h.steps.forEach(s=>add(ol,'li',s))
    add(d,'small',h.tip)
    const link=add(d,'a',' الدليل المصوّر ↗');link.href='/guide.html#'+h.key;link.target='_blank';link.rel='noopener'
   }
   const b=add(d,'button','افتح '+h.label);b.type='button';b.onclick=()=>{
    dlg.close()
    navigate(h.id)
   }
  }
  if(area.childElementCount>6)area.firstChild.remove()
  area.scrollTop=turn.offsetTop-area.firstChild.offsetTop
  input.value=''
 }
 input.nextElementSibling.onclick=()=>answer(input.value.trim())
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();answer(input.value.trim())}}
 answer('');input.focus()
}
