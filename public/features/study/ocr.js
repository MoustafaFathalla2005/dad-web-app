export async function arabicReader(){
 const {default:engine}=await import('/ocr-reader.js')
 let timeout,expired=false
 const start=engine.createWorker('ara',1,{
  workerPath:'/ocr-worker.js',workerBlobURL:false,corePath:'/ocr-core.js',
  langPath:location.origin,cacheMethod:'none',gzip:true
 })
 try{
  return await Promise.race([start.then(worker=>expired?worker.terminate():worker),new Promise((_,reject)=>{
   timeout=setTimeout(()=>{expired=true;reject(Error('تعذر تحميل قارئ الصور'))},30000)
  })])
 }finally{clearTimeout(timeout)}
}
export async function scanPage(worker,page){
 const view=page.getViewport({scale:1})
 const scale=Math.min(2.5,2100/Math.max(view.width,view.height))
 const viewport=page.getViewport({scale})
 const canvas=document.createElement('canvas')
 canvas.width=Math.ceil(viewport.width)
 canvas.height=Math.ceil(viewport.height)
 let timeout
 try{
  await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
  const result=await Promise.race([worker.recognize(canvas),new Promise((_,reject)=>{
   timeout=setTimeout(()=>reject(Error('انتهت مهلة قراءة الصورة')),30000)
  })])
  return result.data.text.normalize('NFKC').trim()
 }finally{clearTimeout(timeout);canvas.width=canvas.height=0}
}
