import {accountGuide} from './navigation.js'
import {contactStrip} from '../community/panel.js'
import {esc} from '../../shared/html.js'

export const helpIcon='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.3"/></svg>'
export function helpLink(){
 return '<footer class="helpFoot"><a href="#about">'+helpIcon+'المساعدة وحول النظام</a><span>تصميم وتطوير مصطفى فتح الله</span></footer>'
}
export function aboutPage(db,can,grades,contacts){
 const {title,pages}=accountGuide(db,can)
 const current=db.contexts?.find(t=>t.id===db.context)
 const scope=(db.teacher||db.assistant)&&db.levels?.length?'<details class="scopeList"><summary>الصفوف المتاحة لك ('+db.levels.length+')</summary>'+db.levels.map(i=>esc(grades[i])).join('، ')+'</details>':''
 const start=db.isAdmin?[14,9,1]:db.guardian?[0,20]:db.assistant?[8,2,12]:db.teacher?[1,4,3]:[8,4,12]
 const steps=start.map(i=>pages.find(p=>p.id===i)).filter(Boolean)
 const shortcut=steps.length?'<nav class="actions" aria-label="خطوات البداية"><strong>ابدأ هنا</strong>'+steps.map(({id,label},i)=>'<a href="#page-'+id+'">'+(i+1)+' · '+esc(label)+'</a>').join('')+'</nav>':''
 const links=pages.map(({id,label,detail})=>'<li><a href="#page-'+id+'">'+esc(label)+'</a><p>'+esc(detail)+'</p></li>').join('')
 const intro=db.login?'بعد تسجيل الدخول، ستجد هنا روابط صفحاتك وشرح ما يمكنك عمله في كل صفحة.':current?'المعلم الحالي · '+esc(current.name)+' — '+esc(current.subject):db.guardian?'تظهر لك بيانات الأبناء المرتبطين بحسابك فقط.':db.faculty?'اختر الصف أولًا. تتحدد صلاحياتك حسب تكليف الإدارة.':'اختر اسم الصفحة للانتقال إليها.'
 return `<main class="aboutPage">
  <div class="aboutTop"><strong><img src="/dad.svg?v=2" width="38" height="38" alt="">بيان</strong><a href="#back">${db.login?'تسجيل الدخول':'العودة للصفحة السابقة'} ←</a></div>
  <h1>حول النظام</h1>
  <p>منصة بيان لتعليم اللغة العربية ومتابعة الدراسة من الابتدائي إلى الثانوي.</p>
  <a class="quickHelp" href="#publicContacts">التواصل والدفع ↓</a>
  <section class="guide"><div class="guideHead"><h2>${db.login?'دليل الاستخدام':'صفحاتي وصلاحياتي'}</h2><span>${title}</span></div>
  <p>${intro}</p>${scope}${shortcut}
  ${db.login?'<a href="#back">الدخول بحسابي</a>':links?'<ul>'+links+'</ul>':'<p>لم تُسند إليك صفوف حاليًا. تواصل مع الإدارة.</p>'}
  </section>
  <section class="helpNotes"><h2>المساعدة</h2><a class="quickHelp" href="/guide.html" target="_blank" rel="noopener">دليل بيان المصوّر · ٣ أيام ↗</a>
  <details><summary>نسيت كلمة المرور؟</summary><p>اطلب من الإدارة إصدار كلمة مرور جديدة. لا ترسل كلمة المرور أو رمز التحقق في رسالة.</p></details>
  ${!db.teacher&&!db.assistant&&!db.guardian?'<details><summary>انقطع الاتصال أثناء الامتحان؟</summary><p>ابقَ في نفس التبويب. بعد عودة الاتصال، شغّل الكاميرا إذا طُلبت وانتظر تأكيد حفظ الإجابات. وقت الامتحان مستمر.</p></details>':''}
  <details><summary>كيف أتأكد من تسجيل الدفعة؟</summary><p>تأكد من اسم المستلم قبل التحويل، وأرسل مرجع العملية للإدارة. تُسجّل الدفعة بعد مراجعتها.</p></details>
  </section>
  <div id="publicContacts" tabindex="-1">${contactStrip(contacts,db.login)}</div>
 </main>`
}
