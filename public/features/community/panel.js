import {esc} from '../../shared/html.js'
export function gmailCompose(email){
 const query=new URLSearchParams({view:'cm',fs:'1',to:email,su:'استفسار من منصة بيان',body:'مرحبًا، أرغب في الاستفسار عن '})
 return 'https://mail.google.com/mail/?'+query
}
const local=n=>n.replace(/^\+20/,'0')
const symbols={
 phone:'M5 3h4l1.5 5-3 2a15 15 0 006.5 6.5l2-3L21 15v4a2 2 0 01-2 2C10 20 4 14 3 5a2 2 0 012-2Z',
 mail:'M3 5h18v14H3z M3 6l9 7 9-7',
 chat:'M4 17a9.5 9.5 0 113 3L2 22z M8 8q0 6 7 8l2-2-3-1-1 1-3-3 1-1-1-3z',
 pay:'M2 5h20v14H2z M2 10h20 M6 15h4',
 share:'M9 12a3 3 0 11-6 0 3 3 0 016 0 M21 5a3 3 0 11-6 0 3 3 0 016 0 M21 19a3 3 0 11-6 0 3 3 0 016 0 M9 10.5l6-4 M9 13.5l6 4'
}
const symbol=name=>'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="'+symbols[name]+'"/></svg>'
export function contactStrip(c,login){
 if(!c)return '<p role="status">بيانات التواصل غير متاحة الآن. <button type="button" data-op="retryContacts">إعادة المحاولة</button></p>'
 const whatsapp=c.phones.find(x=>/^01[0125]\d{8}$/.test(local(x)))
 const chat=whatsapp?'https://wa.me/2'+local(whatsapp)+'?text='+encodeURIComponent('أرغب في معرفة مواعيد دروس اللغة العربية وطريقة التسجيل في بيان'):''
 return `<section class="aboutContacts" aria-label="التواصل والدفع">
 <h2>التواصل والدفع</h2><p>${esc(c.headline)}</p>
 ${c.phones.map(n=>'<div class="contactRow">'+symbol('phone')+'<a dir="ltr" href="tel:'+esc(n)+'">'+esc(n)+'</a></div>').join('')}
 ${c.emails.map(n=>'<div class="contactRow">'+symbol('mail')+'<a dir="ltr" href="mailto:'+esc(n)+'">'+esc(n)+'</a><a class="webMail" href="'+esc(gmailCompose(n))+'" target="_blank" rel="noopener noreferrer">إرسال عبر Gmail ↗</a></div>').join('')}
 <div class="aboutActions">
 ${chat?'<a class="chatLink" target="_blank" rel="noopener noreferrer" href="'+chat+'">'+symbol('chat')+'الحجز عبر واتساب</a>':''}
 ${c.payment?'<button type="button" data-op="transfer">'+symbol('pay')+'الدفع عبر إنستا باي</button>':''}
 <button type="button" data-op="shareSchool">${symbol('share')}مشاركة المنصة</button></div>
 <p>لإتمام المراسلة، اضغط «إرسال» داخل البريد أو واتساب.</p>
 </section><footer class="helpFoot"><a href="#back">${login?'العودة لتسجيل الدخول':'العودة إلى حسابي'}</a><span>تصميم وتطوير مصطفى فتح الله</span></footer>`
}
export function transferInfo(c){
 const address=c.link?.match(/^https:\/\/ipn\.eg\/S\/([a-zA-Z0-9._-]+)\/instapay\//)?.[1]
 return '<p>اختر التحويل لرقم موبايل في تطبيق إنستا باي. تأكد من اسم المستلم والمبلغ مع الإدارة قبل التأكيد.</p><strong dir="ltr">'+esc(c.payment)+'</strong> <button type="button" data-op="copyPayment">نسخ الرقم</button>'+
 (address?'<p>عنوان الاستلام <bdi dir="ltr">'+esc(address)+'@instapay</bdi></p>':'')+
 (c.link?'<p><a class="payDirect" href="'+esc(c.link)+'" target="_blank" rel="noopener noreferrer">فتح إنستا باي للتحويل</a></p>':'')+
 '<p>أرسل رقم مرجع العملية للإدارة للمراجعة. لن تتغير الشهرية تلقائيًا. لا ترسل الرقم السري أو رمز التحقق.</p>'
}
export function contactForm(c){
 return `<form id="contacts">
 <label>عبارة الصفحة الرئيسية<input required maxlength="100" name="headline" value="${esc(c.headline)}"></label>
 <label>أرقام الهاتف، كل رقم في سطر. أول موبايل مصري لواتساب<textarea dir="ltr" required name="phones">${esc(c.phones.join('\n'))}</textarea></label>
 <label>البريد الإلكتروني، كل عنوان في سطر<textarea dir="ltr" required name="emails">${esc(c.emails.join('\n'))}</textarea></label>
 <label>رقم استلام إنستا باي، امسحه لإخفاء الدفع<input dir="ltr" name="payment" value="${esc(c.payment)}"></label>
 <label>رابط الاستلام من التطبيق، اختياري<input type="url" dir="ltr" name="link" value="${esc(c.link)}" placeholder="https://ipn.eg/…"></label>
 <button class="primary">حفظ بيانات التواصل</button></form>`
}
export function complaintsPage(db,child,grade){
 const staff=db.teacher,people=db.advisers?.[child]||[]
 const items=(db.complaints||[]).filter(x=>staff?x.g===grade:x.child===child)
 const form=staff?'':`<form id="complaint" class="card">
 <h2>إرسال شكوى باسم حسابك</h2>
 <input type="hidden" name="child" value="${esc(child)}">
 ${people.length?'<label>تصل الشكوى للإدارة وللمعلم<select name="owner" required>'+people.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+' · '+esc(t.subject)+'</option>').join('')+'</select></label>':'<p>لا يوجد مدرس متاح. ستصل الشكوى للإدارة.</p>'}
 <label>تفاصيل الشكوى<textarea name="message" required maxlength="1500" placeholder="اكتب ما حدث بدون كلمات مرور أو بيانات دفع"></textarea></label>
 <button class="primary">إرسال الشكوى</button></form>`
 return form+'<section class="card"><h2>الشكاوى · '+items.filter(x=>!x.closed).length+' مفتوحة</h2>'+
 (items.map(x=>`<article class="ticket"><strong>${esc(x.name)} · ${esc(x.role)}</strong>
 <p>الطالب ${esc(x.student)} · ${esc(x.teacher)} · ${new Date(x.at).toLocaleString('ar-EG')}</p>
 <p class="paper">${esc(x.message)}</p>
 ${x.closed?'<strong>تم الرد · '+esc(x.by)+'</strong><p class="paper">'+esc(x.answer)+'</p>':staff?'<button type="button" data-op="replyTicket" data-id="'+esc(x.id)+'">الرد وإغلاق الشكوى</button>':'قيد المراجعة'}</article>`).join('')||'<p>لا توجد شكاوى حتى الآن.</p>')+'</section>'
}