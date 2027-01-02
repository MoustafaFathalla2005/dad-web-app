import {controls} from '../experience/preferences.js'
import {esc} from '../../shared/html.js'
export const times={flexible:'أي وقت مناسب',morning:'صباحًا',afternoon:'بعد الظهر',evening:'مساءً'}
export function landing(brand,art,form){
 return `<main class="welcome">
 <div class="siteHead">${brand}<nav><a href="#about">حول بيان</a>${controls()}</nav></div>
 <div class="portal">
 <section class="pitch"><div class="pitchText"><div class="kicker">دروس اللغة العربية</div>
 <h1>من أول حرف<br>إلى آخر امتحان<span>.</span></h1>
 <p id="featured">دروس ومراجعات للابتدائي والإعدادي والثانوي</p>
 <button type="button" data-op="bookSeat" class="reserve">اطلب حجز حصة <span aria-hidden="true">←</span></button></div>${art}</section>
 ${form}</div>
 <section class="benefits" aria-label="مزايا بيان">
 <article><b>١</b><div><h2>افهم الدرس</h2><p>ارجع للشرح والملفات وقت المراجعة.</p></div></article>
 <article><b>٢</b><div><h2>اختبر نفسك</h2><p>حلّ امتحان الدرس وتابع نتيجتك.</p></div></article>
 <article><b>٣</b><div><h2>تابع تقدّمك</h2><p>تقارير للطالب ووليّ الأمر عن الحضور والواجبات.</p></div></article>
 </section></main>`
}
export async function publicRequest(body){
 const r=await fetch('/api/school',{method:'POST',cache:'no-store',headers:{'content-type':'application/json','x-bayan':'1'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('تعذّر الاتصال بالإدارة. حاول مجددًا.')
 const result=await r.json()
 if(!r.ok||result.error)throw Error(result.error||'تعذّر إرسال الطلب')
 return result
}
export function showTeacher(teachers){
 const el=document.querySelector('#featured')
 const teacher=teachers.find(t=>t.id==='F')||teachers[0]
 if(el&&teacher)el.textContent='مع أ. '+teacher.name+' · '+teacher.subject
}
export function booking(teachers,grades,modal){
 if(!teachers?.length)return modal('طلب حجز','لا توجد صفوف مفتوحة للحجز حاليًا. يمكنك التواصل مع الإدارة من صفحة حول النظام.')
 modal('طلب حجز حصة',`<form id="requestSeat">
 <p>اختر الموعد المفضّل. تتواصل معك الإدارة أو المعلم لتأكيد الموعد قبل أي دفع.</p>
 <label>الصف الدراسي<select required name="grade"><option value="">اختر الصف</option>${grades.map((g,i)=>teachers.some(t=>t.levels.includes(i))?'<option value="'+i+'">'+g+'</option>':'').join('')}</select></label>
 <label>المعلم والمادة<select required name="owner"><option value="">اختر الصف أولًا</option></select></label>
 <label>الفترة المفضلة<select name="time">${Object.entries(times).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')}</select></label>
 <label>اسم ولي الأمر أو المتقدّم البالغ<input required minlength="2" maxlength="55" name="firstName" autocomplete="given-name"></label>
 <label>بريد للتواصل مع الإدارة (اختياري)<input type="email" name="email" dir="ltr" maxlength="200"></label>
 <label>عرفتنا منين؟ (اختياري)<select name="channel"><option value="">غير محدد</option><option value="friend">ترشيح شخصي</option><option value="facebook">فيسبوك</option><option value="whatsapp">واتساب</option><option value="search">بحث</option><option value="other">أخرى</option></select></label>
 <label>كود الدعوة (اختياري)<input name="referral" dir="ltr" maxlength="10" pattern="[a-fA-F0-9]{10}"></label>
 <label>موبايل للتواصل في مصر<input dir="ltr" required name="phone" autocomplete="tel" type="tel" maxlength="20" placeholder="01xxxxxxxxx"></label>
 <input hidden tabindex="-1" autocomplete="off" name="website">
 <label class="consent"><input type="checkbox" name="consent" required> أوافق على إرسال البريد للإدارة ومشاركة الاسم والرقم مع الإدارة والمعلم المختار للتواصل بخصوص الحجز.</label>
 <button class="primary">إرسال طلب الانضمام</button></form>`)
 const form=document.querySelector('#requestSeat')
 form.elements.grade.onchange=()=>{
  const value=form.elements.grade.value
  const options=value===''?[]:teachers.filter(t=>t.levels.includes(Number(value)))
  form.elements.owner.replaceChildren(...options.map(t=>new Option(t.name+' · '+t.subject,t.id)))
 }
}
export async function sendBooking(data,modal){
 const result=await publicRequest({...data,op:'requestSeat',grade:Number(data.grade),consent:data.consent==='on'})
 if(!result.received)throw Error('لم يصل تأكيد الحفظ. حاول مرة أخرى.')
 modal('تم استلام طلبك','<p>يمكن للإدارة والمعلم المختار الآن مراجعة طلبك. انتظر اتصالًا لتأكيد الموعد. لا يلزم دفع أي مبلغ الآن.</p>')
}
