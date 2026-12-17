let promptEvent
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e})
window.addEventListener('appinstalled',()=>{promptEvent=null})
export function activatePreferences(){
 try{document.documentElement.dataset.mode=localStorage.getItem('bayan.mode')||'light'}catch{}
 if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('/sw.js').catch(()=>{})
}
export function preferenceBar(){
 return '<div class="preferences"><button data-op="theme" type="button">المظهر والقراءة</button><button type="button" data-op="installApp">تثبيت التطبيق</button></div>'
}
export function chooseMode(modal){
 modal('المظهر والقراءة','<div class="actions">'+[['light','نهاري'],['dark','ليلي'],['read','قراءة بخط أكبر']].map(([key,name])=>'<button type="button" data-op="mode" data-id="'+key+'" aria-pressed="'+(key===document.documentElement.dataset.mode)+'">'+name+'</button>').join('')+'</div><p>يُحفظ اختيارك على هذا الجهاز.</p>')
}
export function applyMode(key){
 if(!['light','dark','read'].includes(key))return
 document.documentElement.dataset.mode=key
 try{localStorage.setItem('bayan.mode',key)}catch{}
}
export async function installApp(modal){
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return modal('بيان','التطبيق مفتوح بالفعل في وضع مستقل.')
 if(promptEvent){
  const pending=promptEvent
  promptEvent=null
  await pending.prompt()
  return
 }
 modal('تثبيت بيان على هاتفك','<p><b>آيفون وآيباد</b><br>افتح الموقع في Safari، واضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية».</p><p><b>أندرويد</b><br>افتح قائمة Chrome واختر «إضافة إلى الشاشة الرئيسية» ثم «تثبيت» إذا ظهر الخيار.</p><p>تحتاج إلى الإنترنت للدخول والحفظ على الخادم. لا تغلق تبويب الامتحان إذا انقطع الاتصال.</p>')
}