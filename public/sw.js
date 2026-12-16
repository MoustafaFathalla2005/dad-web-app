self.addEventListener('push',event=>{
 event.waitUntil((async()=>{
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  clients.forEach(c=>c.postMessage({type:'bayan-update'}))
  await self.registration.showNotification('بيان',{body:'وصلك تحديث جديد. افتح المنصة لمراجعته.',tag:'bayan-update',icon:'/apple-touch-icon.png',dir:'rtl',lang:'ar'})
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