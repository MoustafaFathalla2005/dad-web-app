import {esc} from './shared/html.js'
export async function panel(call,modal,mfa){
 const request=(action,values={})=>call({op:'automation',action,...values})
 const d=await request('preview')
 if(!d.message)throw Error('سجّل الدخول مجددًا')
 const text=encodeURIComponent(d.message)
 modal('ملخص الإدارة','<p class="paper">'+esc(d.message)+'</p>'+
 '<p>اختر المستلم وراجع الرسالة قبل إرسالها.</p><div class="actions">'+
 '<a target="_blank" rel="noreferrer" href="https://wa.me/?text='+text+'">واتساب</a>'+
 '<a target="_blank" rel="noreferrer" href="https://t.me/share/url?url='+encodeURIComponent(location.origin)+'&amp;text='+text+'">تيليجرام</a></div>'+
 '<details><summary>ربط n8n · '+(d.connected?'مفتاح مفعّل':'غير مفعّل')+'</summary>'+
 '<p>المفتاح يتيح قراءة الملخص فقط. إنشاؤه يلغي المفتاح السابق ولا يشغّل إرسالًا تلقائيًا.</p>'+
 '<form id="automationKey" autocomplete="off"><label>كلمة مرور الأدمن<input required type="password" name="old" autocomplete="off"></label>'+
 (mfa?'<label>رمز التحقق<input name="otp" required autocomplete="one-time-code"></label>':'')+
 '<fieldset><legend>قنوات المستخدمين</legend><label>اسم بوت تيليجرام بدون @<input name="telegram" dir="ltr" maxlength="32" value="'+esc(d.telegram||'')+'"></label><label>رقم واتساب التجاري الدولي بدون +<input name="whatsapp" dir="ltr" maxlength="15" value="'+esc(d.whatsapp||'')+'"></label><button value="relay">حفظ وإنشاء مفتاح قنوات</button>'+((d.telegram||d.whatsapp)?'<button value="stopRelay">إيقاف القنوات وإلغاء الاشتراكات</button>':'')+'</fieldset>'+
 '<button value="rotate">إنشاء مفتاح</button>'+(d.connected?'<button value="disable">إلغاء المفتاح</button>':'')+'<p role="alert"></p></form></details>')
 const f=document.querySelector('#automationKey')
 f.onsubmit=async e=>{
  e.preventDefault();e.stopPropagation()
  if(f.dataset.busy)return
  f.dataset.busy='yes'
  try{
   if(!e.submitter||!confirm('تأكيد العملية؟ إصدار مفتاح جديد يلغي السابق لنفس الخدمة.'))return
   const result=await request(e.submitter.value,Object.fromEntries(new FormData(f)))
   if(Object.hasOwn(result,'relay')){
    modal('قنوات n8n',result.relay?'<label>انسخ المفتاح مرة واحدة إلى X-Bayan-Relay في بيانات اعتماد n8n<input readonly dir="ltr" value="'+esc(result.relay)+'"></label>':'تم إيقاف القنوات')
    return
   }
   if(!Object.hasOwn(result,'key'))throw Error('انتهت الجلسة')
   modal('ربط n8n',result.key?'<label>انسخ المفتاح مرة واحدة إلى X-Bayan-Report في بيانات اعتماد n8n<input readonly dir="ltr" value="'+esc(result.key)+'"></label>':'تم إيقاف المفتاح')
  }catch(err){f.querySelector('[role=alert]').textContent=err.message}
  finally{f.reset();delete f.dataset.busy}
 }
}

export async function channels(call,modal){
 const request=(action,channel)=>call({op:'channels',action,channel})
 const data=await request('list')
 if(!data.channels)throw Error('سجّل الدخول من جديد')
 modal('تنبيهات الرسائل','<p>اشتراك اختياري حتى انتهاء جلسة الدخول. نرسل تنبيهًا عامًا عند وجود تحديثات في حسابك. أرسل إيقاف لإلغاء الربط.</p><section id="channelList">'+data.channels.map(x=>'<article class="ticket"><b>'+(x.channel==='telegram'?'تيليجرام':'واتساب')+'</b> '+(x.handle?'<button data-channel="'+x.channel+'" data-action="'+(x.linked?'stop':'pair')+'">'+(x.linked?'إلغاء الاشتراك':'ربط حسابي')+'</button>':'بانتظار إعداد الإدارة')+'</article>').join('')+'<p role="status"></p></section>')
 const panel=document.querySelector('#channelList')
 panel.onclick=async e=>{
  const {channel,action}=e.target.dataset
  if(!channel)return
  const handle=data.channels.find(x=>x.channel===channel).handle
  e.target.disabled=true
  try{
   const result=await request(action,channel)
   if(result.stopped)return await channels(call,modal)
   if(!result.code)throw Error('انتهت الجلسة')
   const href=channel==='telegram'?'https://t.me/'+handle:'https://wa.me/'+handle
   modal('تأكيد الاشتراك','<p>افتح المحادثة الخاصة ثم انسخ وأرسل الكود خلال ٥ دقائق. لا تشاركه مع أحد.</p><input aria-label="كود الربط" readonly dir="ltr" value="'+esc(result.code)+'"><a target="_blank" rel="noreferrer" href="'+esc(href)+'">افتح المحادثة</a>')
  }catch(err){panel.querySelector('[role=status]').textContent=err.message}
  finally{e.target.disabled=false}
 }
}
