// Read only the text layer in the teacher's browser. Never upload the file to an AI service.
export async function lessonText(base64){
 const {getDocument,GlobalWorkerOptions}=await import('./pdf.js')
 GlobalWorkerOptions.workerSrc='/pdf.worker.js'
 const data=Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
 const job=getDocument({data,isEvalSupported:false,disableFontFace:true,useWasm:false})
 const timer=setTimeout(()=>job.destroy(),30000)
 try{
  const pdf=await job.promise
  let text=''
  const limit=Math.min(pdf.numPages,25)
  let pages=0
  for(let i=1;i<=limit&&text.length<40000;i++){
   const page=await pdf.getPage(i)
   const content=await page.getTextContent()
   text+=' '+content.items.map(x=>x.str).join(' ')
   pages++
   page.cleanup()
  }
  if(!text.trim())throw Error('لا يوجد نص قابل للاستخراج')
  return {text:text.slice(0,40000),pages,total:pdf.numPages}
 }finally{clearTimeout(timer);await job.destroy()}
}