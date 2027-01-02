// Network first. Only the static, public app shell is available offline.
const shell='bayan-shell-v48'
const assets=['/features/experience/group-plan.js','/features/experience/group-dialog.js','/features/study/review-model.js','/features/experience/planner.js','/features/experience/capacity.js','/features/study/review-plan.js','/features/study/clips.js','/features/study/writing.js','/features/study/study-access.js','/features/study/voice-check.js','/features/study/sources.js','/features/study/narrate.js','/guide.js','/features/help/chat.js','/features/study/notebook.js','/','/index.html','/app.js','/automation.js','/features/admissions/analytics.js','/desk.js','/features/study/tutor.js','/features/study/studio.js','/features/study/reading.js','/features/study/contrast.js','/features/study/curriculum.js','/features/study/device-tutor.js','/features/study/source-room.js','/features/study/egypt.js','/features/study/arabic.js','/features/study/coach.js','/features/study/conversation.js','/features/study/ocr.js','/programs.js','/payroll.js','/contracts.js','/finance.js','/export.js','/fflate.js','/core.js','/style.css','/features/experience/river.js','/features/experience/workspace.css','/finish.css','/ui-fixes.css','/latin-400.woff2','/latin-700.woff2','/latin-800.woff2','/dad.svg','/shared/html.js',
 '/800.woff2','/400.woff2','/700.woff2','/features/help/reload.js','/features/help/manual.js','/features/help/personal.js','/features/help/personal.css','/features/help/menu.css','/features/help/menu.js','/features/help/about.css','/features/help/about.js','/features/help/path.js','/features/help/navigation.js',
 '/features/community/panel.js','/features/study/books.css','/features/study/uploads.js','/features/study/books.js','/features/study/search.js','/features/exams/attempt.js',
 '/features/admissions/landing.js','/features/admissions/queue.js','/features/admissions/forms.js','/features/experience/preferences.js',
 '/features/experience/tools.js','/features/experience/progress.js','/features/experience/screen.css']
self.addEventListener('install',ev=>ev.waitUntil(caches.open(shell).then(cache=>cache.addAll(assets))))
self.addEventListener('activate',ev=>ev.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bayan-shell-')&&k!==shell).map(k=>caches.delete(k))))))
// Only versioned, public model weights and runtime. No recordings, lessons, or API replies.
const modelCache='bayan-speech-1'
const models=new Set(['/nutq.onnx','/tashkil.onnx','/hear-encoder.onnx','/hear-decoder.onnx','/hear-vocab.json','/ort-wasm-simd-threaded.wasm'])
async function modelResponse(request){
 let cache
 try{
  cache=await caches.open(modelCache)
  const cached=await cache.match(request)
  if(cached)return cached
 }catch{}
 const response=await fetch(request)
 if(cache&&response.status===200&&!response.redirected&&!response.headers.get('content-type')?.includes('text/html')){
  try{await cache.put(request,response.clone())}catch{}
 }
 return response
}
self.addEventListener('fetch',ev=>{
 const url=new URL(ev.request.url)
 if(ev.request.method==='GET'&&url.origin===self.location.origin&&!url.search&&models.has(url.pathname)&&!ev.request.headers.has('range')){
  ev.respondWith(modelResponse(ev.request));return
 }
 if(ev.request.method!=='GET'||url.origin!==self.location.origin||!assets.includes(url.pathname))return
 ev.respondWith((async()=>{
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),4500)
  try{
   const response=await fetch(ev.request,{signal:controller.signal})
   if(response.status<500)return response
   return await caches.match(url.pathname,{cacheName:shell})||response
  }catch{
   return await caches.match(url.pathname,{cacheName:shell})||Response.error()
  }finally{clearTimeout(timeout)}
 })())
})
self.addEventListener('push',event=>{
 event.waitUntil((async()=>{
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  clients.forEach(c=>c.postMessage({type:'bayan-update'}))
  const seq=event.data?.json()?.seq
  const previous=await self.registration.getNotifications({tag:'bayan-update'})
  if(seq&&previous.some(n=>n.data?.seq>=seq))return
  await self.registration.showNotification('بيان',{data:{seq},silent:clients.some(c=>c.focused),body:'وصلك تحديث جديد. افتح المنصة لمراجعته.',tag:'bayan-update',icon:'/apple-touch-icon.png',dir:'rtl',lang:'ar'})
 })())
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  if(tabs.length){await tabs[0].focus();tabs[0].postMessage({type:'bayan-open'});return}
  await self.clients.openWindow('/?inbox=1')
 })())
})
