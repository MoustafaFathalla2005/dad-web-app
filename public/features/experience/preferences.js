let promptEvent
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e})
window.addEventListener('appinstalled',()=>{promptEvent=null})
export function activatePreferences(){
 try{
 const saved=localStorage.getItem('bayan.mode')
 document.documentElement.dataset.mode=saved?(saved==='dark'?'dark':'light'):(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')
 document.documentElement.dataset.large=String(saved==='read'||localStorage.getItem('bayan.large')==='true')
 }catch{}
 if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('/sw.js').catch(()=>{})
}
const art={
 light:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 dark:'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
 type:'M3 6h12M9 6v13m-3 0h6m3-6h7m-3.5-3.5v7',
 installApp:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 theme:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM12 2v20M16 7v10M19 10v4',
 info:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm0 6v5m0 3v.1'
}
const glyph=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+art[k]+'"/></svg>'
export const controls=()=>[['theme','المظهر'],['installApp','تثبيت التطبيق']].map(([op,title])=>'<button class="toolIcon" type="button" data-op="'+op+'" title="'+title+'" aria-label="'+title+'">'+glyph(op)+'</button>').join('')
export function preferenceBar(){return '<div class="preferences">'+controls()+'</div>'}
export function chooseMode(modal){
 const d=document.documentElement.dataset
 modal('المظهر','<div class="modes">'+[['light','نهاري'],['dark','ليلي'],['type','تكبير الخط']].map(([k,label])=>'<button data-op="mode" data-id="'+k+'" aria-pressed="'+(k==='type'?d.large==='true':d.mode===k)+'">'+glyph(k)+label+'</button>').join('')+'</div><p class="modeNote">'+glyph('info')+'يُحفظ اختيارك على الجهاز. اضغط تكبير الخط مرة أخرى للعودة للحجم العادي.</p>')
}
export function applyMode(k){
 const d=document.documentElement.dataset
 if(k==='type')d.large=String(d.large!=='true')
 else if(['dark','light'].includes(k))d.mode=k
 try{localStorage.setItem('bayan.mode',d.mode);localStorage.setItem('bayan.large',d.large)}catch{}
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