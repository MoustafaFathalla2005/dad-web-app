// Text extraction and optional Arabic OCR run in the teacher's browser. Never upload the file to an AI service.
export function pageText(items){
 const lines=[]
 let line=[]
 function flush(){
  if(!line.length)return
  const letters=line.filter(x=>/\p{L}/u.test(x))
  // Some PDF writers place individual Arabic glyphs from left to right.
  const visual=letters.length>3&&letters.filter(x=>x.length===1&&/\p{Script=Arabic}/u.test(x)).length>letters.length*.6&&/[\ufb50-\ufdff\ufe70-\ufeff]/u.test(line.join(''))
  const text=visual?line.reverse().join(''):line.join(' ')
  lines.push(text.normalize('NFKC').replace(/ی/g,'ي'))
  line=[]
 }
 for(const item of items){
  line.push(item.str||'')
  if(item.hasEOL)flush()
 }
 flush()
 return lines.join('\n')
}
export async function lessonText(base64,start=1,{whole=false,active=()=>true,report=()=>{}}={}){
 const {getDocument,GlobalWorkerOptions}=await import('/pdf.js')
 GlobalWorkerOptions.workerSrc='/pdf.worker.js'
 const data=base64 instanceof Uint8Array?base64:Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
 const job=getDocument({data,isEvalSupported:false,disableFontFace:true,useWasm:false})
 let worker,scans=0,scanFailed=false
 const timer=setTimeout(()=>job.destroy(),150000)
 try{
  const pdf=await job.promise
  let text=''
  if(!Number.isInteger(start)||start<1||start>pdf.numPages)throw Error('رقم الصفحة خارج الكتاب')
  const limit=Math.min(pdf.numPages,start+(whole?499:24))
  const budget=whole?1500000:40000
  let pages=0
  const sources=[]
  for(let i=start;i<=limit&&text.length<budget;i++){
   if(!active())throw Error('توقفت القراءة')
   if(whole&&i%5===1){
    report(i,limit)
    await new Promise(resolve=>setTimeout(resolve,0))
   }
   const page=await pdf.getPage(i)
   const content=await page.getTextContent()
   let body=pageText(content.items).slice(0,budget-text.length)
   if(!/\p{L}/u.test(body)&&scans<5&&!scanFailed){
    try{
    const {arabicReader,scanPage}=await import('./ocr.js')
    worker??=await arabicReader()
    body=(await scanPage(worker,page)).slice(0,budget-text.length)
    scans++
    }catch{scanFailed=true} // Keep readable pages in mixed documents.
   }
   sources.push({page:i,text:body})
   text+=body+' '
   pages++
   page.cleanup()
  }
  if(!text.trim()&&scanFailed)throw Error("تعذر تشغيل قارئ الصور. تأكد من الاتصال ثم أعد المحاولة.")
  if(!text.trim())throw Error('لا يوجد نص قابل للاستخراج')
  return {text:text.slice(0,40000),pages,sources,scans,scanFailed,total:pdf.numPages}
 }finally{clearTimeout(timer);await worker?.terminate();await job.destroy()}
}
