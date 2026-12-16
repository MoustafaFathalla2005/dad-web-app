const esc=value=>String(value??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const local=n=>n.replace(/^\+20/,'0')
export function contactStrip(c,login){
 if(!c)return '<footer class="contactStrip">تصميم وتطوير مصطفى فتح الله</footer>'
 const whatsapp=c.phones.find(x=>/^01[0125]\d{8}$/.test(local(x)))
 const chat=whatsapp?'https://wa.me/2'+local(whatsapp)+'?text='+encodeURIComponent('أرغب في معرفة مواعيد دروس اللغة العربية وطريقة التسجيل في بيان'):''
 return `<footer class="contactStrip">
 <div><strong>${esc(c.headline)}</strong>${login?'<p>دروس ومراجعات وامتحانات للابتدائي والإعدادي والثانوي، ومتابعة لولي الأمر.</p>':''}</div>
 <div class="contactLinks">${c.phones.map(n=>'<a dir="ltr" href="tel:'+esc(n)+'">'+esc(n)+'</a>').join('')}
 ${c.emails.map(n=>'<a dir="ltr" href="mailto:'+esc(n)+'">'+esc(n)+'</a>').join('')}
 ${chat?'<a class="chatLink" target="_blank" rel="noopener noreferrer" href="'+chat+'">استفسر عن الحجز على واتساب</a>':''}
 <button type="button" data-op="shareSchool">مشاركة المنصة</button>
 ${c.payment?'<button type="button" data-op="transfer">الدفع عبر إنستا باي</button>':''}</div>
 <small>تصميم وتطوير الموقع · مصطفى فتح الله</small></footer>`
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