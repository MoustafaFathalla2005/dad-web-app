// One browser worker per open conversation. Never send questions to a model host.
export function deviceTutor(root,valid,lock){
 const area=document.createElement('details')
 area.innerHTML=`<summary>شرح أعمق على جهازك · Qwen 3</summary>
 <p>تجريبي. يحتاج متصفحًا يدعم WebGPU وذاكرة رسومية كافية. أول تحميل من Hugging Face نحو ٢٫٣ جيجابايت. استخدم واي فاي. قد يعيد المتصفح التنزيل إذا حذف ملفات التخزين.</p>
 <p>الأسئلة والنصوص تُعالج داخل جهازك. راجع الشرح مع معلّمك.</p>
 <button type="button">فحص الجهاز وتحميل النموذج</button>
 <small aria-live="polite"></small>`
 root.querySelector('form').before(area)
 const button=area.querySelector('button'),status=area.querySelector('small')
 let worker,pending,ready=false,timer,version=0
 const off=(message='')=>{
  version++;clearTimeout(timer);worker?.terminate();worker=null;ready=false
  pending?.reject(Error());pending=null;lock(false)
  button.textContent='فحص الجهاز وتحميل النموذج';status.textContent=message
 }
 const fail=()=>off('تعذر تشغيل النموذج. جرّب متصفحًا حديثًا أو استخدم المكتبة دون تنزيل.')
 button.onclick=async()=>{
  if(worker)return off()
  const job=++version
  try{
   const adapter=await navigator.gpu?.requestAdapter()
   if(job!==version||!valid())return
   if(!adapter?.features.has('shader-f16'))return off('الجهاز لا يدعم هذا النموذج. المكتبة والكتب متاحة.')
   if(!confirm('بدء تشغيل النموذج؟ قد يُنزّل نحو ٢٫٣ جيجابايت على هذا الجهاز.'))return
   worker=new Worker('/tutor-worker.js',{type:'module'})
   lock(true);button.textContent='إيقاف التحميل';status.textContent='جارٍ التحضير…'
   worker.onerror=fail
   worker.onmessage=({data})=>{
    if(job!==version||!valid())return off()
    if(data.error)return fail()
    if(Number.isFinite(data.progress))status.textContent='جارٍ تجهيز النموذج · '+data.progress+'٪'
    if(data.ready){ready=true;button.textContent='إيقاف النموذج';status.textContent='جاهز للشرح'}
    if(data.answer&&pending){
     clearTimeout(timer);status.textContent='جاهز للشرح';pending.resolve(data);pending=null
    }
   }
   worker.postMessage({})
  }catch{fail()}
 }
 return {off,get pending(){return !!pending},get ready(){return ready},ask(payload){
  if(!ready||pending)return Promise.reject(Error())
  return new Promise((resolve,reject)=>{
   pending={resolve,reject};timer=setTimeout(fail,120000)
   status.textContent='جارٍ الشرح…';worker.postMessage(payload)
  })
 }}
}
