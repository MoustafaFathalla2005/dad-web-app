import {esc} from '../../shared/html.js'
import {grades,day} from '../../core.js'
export function currentTerm(){return day()>='2027-02-06'?2:1}
const portal='https://studentbooks.moe.gov.eg/Books'
const link=(url,title,cls='')=>`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} <span aria-hidden="true">↗</span></a>`
export function booksPage(db,g,manual){
 const term=manual||currentTerm(),today=day()
 const dates=g===8?['١٦–٢١ يناير ٢٠٢٧','٢٩ مايو–٣ يونيو ٢٠٢٧']:g===11?['راجع جدول المدرسة','٢٦ يونيو–٢١ يوليو ٢٠٢٧ للثانوية العامة']:['٩–١٤ يناير ٢٠٢٧ لصفوف النقل',g===10?'١٢–٢٢ يونيو ٢٠٢٧ للبكالوريا':'٢٢–٢٧ مايو ٢٠٢٧ لصفوف النقل']
 const matches=x=>x.g===g&&x.term===term
 const extra=(db.resources||[]).filter(matches)
 const official=schoolBooks.filter(matches).map(x=>({...x,pdf:true})).concat(extra.filter(x=>!x.external&&!x.notes))
 const publishers=[{title:'الأضواء',url:'https://aladwaa.com/ar/'}]
 if(g<6)publishers.push({title:'سلاح التلميذ',url:'https://books.selaheltelmeez.net/'})
 if(g>=10)publishers.push({title:'الامتحان',url:'https://www.maktabaa.com/series/elemtehan'})
 const drop=x=>x.id&&db.isAdmin?`<button type="button" data-op="shareOpen" data-id="resource:${esc(x.id)}">مشاركة</button><button class="dropBook" data-op="dropResource" data-id="${esc(x.id)}">إزالة</button>`:''
 const add=(id,label)=>db.isAdmin?`<button data-op="resource" data-id="${id}">＋ ${label}</button>`:''
 const tile=(x,i)=>`<article class="bookTile"><div aria-hidden="true" class="bookSpine">${['ض','ق','ع'][i%3]}</div><div><small>${x.file?x.file.ext.toUpperCase()+' · '+(x.file.bytes/1000000).toFixed(2)+' MB':x.pdf?'وزارة التربية والتعليم · PDF':'رابط معتمد'}</small><h3>${esc(x.title)}</h3>${x.file?'<button data-op="downloadMaterial" data-id="'+esc(x.id)+'">تنزيل الملف ↓</button>':link(x.url,x.pdf?'فتح الكتاب':'فتح الرابط')}${drop(x)}</div></article>`
 return `<section class="bookRoom">
 <div class="bookBar"><div><small>اللغة العربية · ٢٠٢٦–٢٠٢٧</small><h2>${grades[g]}</h2></div>
 <div class="termSwitch" role="group" aria-label="الفصل الدراسي">${['تلقائي','الترم الأول','الترم الثاني'].map((n,i)=>`<button data-op="term" data-id="${i}" aria-pressed="${i===manual}">${n}</button>`).join('')}</div></div>
 <div class="shelfHead"><h2>كتب ${term===1?'الترم الأول':'الترم الثاني'}</h2>${link(portal,'مكتبة الوزارة')}${add(0,'إضافة كتاب مدرسة')}</div>
 <div class="shelfGrid">${official.length?official.map(tile).join(''):`<div class="noBook"><b>ابحث في مكتبة الوزارة</b><p>مفيش رابط مباشر هنا للترم ده حاليًا. اختر ${grades[g]} ثم اللغة العربية.</p>${link(portal,'تصفّح كتب المدرسة')}</div>`}</div>
 <section class="otherBooks"><div class="shelfHead"><h2>الكتب الخارجية</h2>${add(1,'إضافة كتاب خارجي')}</div>
 <p>فهارس للاطلاع والشراء. تأكد من طبعة ٢٠٢٦–٢٠٢٧ والصف والترم قبل الشراء.</p>
 <div class="publisherLinks">${publishers.map(x=>'<div>'+link(x.url,x.title)+drop(x)+'</div>').join('')}</div></section>
 ${extra.some(x=>x.external)?'<div class="shelfGrid">'+extra.filter(x=>x.external).map(tile).join('')+'</div>':''}
 ${db.isAdmin||extra.some(x=>x.notes)?'<div class="shelfHead"><h2>المذكرات والمراجعات</h2>'+add(2,'إضافة مذكرة')+'</div><div class="shelfGrid">'+extra.filter(x=>x.notes).map(tile).join('')+'</div>':''}
 <details class="bookCalendar"><summary>مواعيد الدراسة والامتحانات</summary>
 <p>${today>'2027-07-21'?'انتهى هذا العام الدراسي. راجع تقويم الوزارة للعام الجديد.':term===1?'الدراسة من ١٢ سبتمبر ٢٠٢٦ · تبدأ إجازة نصف العام ٢٣ يناير.':'يبدأ الترم الثاني ٦ فبراير ٢٠٢٧ وينتهي ٢٤ يونيو.'}</p>
 <p>فترة الامتحانات العامة · ${dates[term-1]}. راجع المدرسة لموعد امتحان اللغة العربية.</p>
 ${link('https://www.cairo.gov.eg/ar/news/2026/septemper/17/c1808859bfd648c89b02acad0b97f77b','الخريطة الزمنية')}</details></section>`
}


const schoolBooks=[
 {
  "g": 1,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary2/Term1/Book_of_Performance_and_Evaluations/Arabic_prim2_t1_Assmt.pdf",
  "title": "كتاب الأداءات والتقييمات"
 },
 {
  "g": 5,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary6/Term1/Book_of_Performance_and_Evaluations/Arabic_prim6_t1_Assmt.pdf",
  "title": "كتاب الأداءات والتقييمات"
 },
 {
  "g": 3,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary4/Term1/Book_of_Performance_and_Evaluations/Arabic_prim4_t1_Assmt.pdf",
  "title": "كتاب الأداءات والتقييمات"
 },
 {
  "g": 6,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory1/Term1/Book_of_Performance_and_Evaluations/Arabic_prep1_t1_Assmt.pdf",
  "title": "كتاب الأداءات والتقييمات"
 },
 {
  "g": 6,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory1/Term1/StudentBook/Arabic_Prep1_T1.pdf",
  "title": "كتاب الطالب · اللغة العربية"
 },
 {
  "g": 7,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory2/Term1/Book_of_Performance_and_Evaluations/Arabic_prep2_t1_Assmt.pdf",
  "title": "كتاب الأداءات والتقييمات"
 },
 {
  "g": 9,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/ClassrHomeAssessmentsTest/Arabic_Sec1_TR1_W6.pdf",
  "title": "تدريب الأسبوع 6"
 },
 {
  "g": 9,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/ClassrHomeAssessmentsTest/Arabic_Sec1_TR1_W7.pdf",
  "title": "تدريب الأسبوع 7"
 },
 {
  "g": 9,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/ClassrHomeAssessmentsTest/Arabic_Sec1_TR1_W8.pdf",
  "title": "تدريب الأسبوع 8"
 },
 {
  "g": 11,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry3/Term1/StudentBook/Arabic_language_Story_Sec3.pdf",
  "title": "القصة المقررة"
 },
 {
  "g": 0,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary1/Term1/Book_of_Performance_and_Evaluations/Arabic_prim1_t1_Assmt.pdf",
  "title": "كتاب الأداءات والتقييمات"
 },
 {
  "g": 2,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary3/Term1/Book_of_Performance_and_Evaluations/Arabic_prim3_t1_Assmt.pdf",
  "title": "كتاب الأداءات والتقييمات"
 },
 {
  "g": 4,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary5/Term1/Book_of_Performance_and_Evaluations/Arabic_prim5_t1_Assmt.pdf",
  "title": "كتاب الأداءات والتقييمات"
 },
 {
  "g": 8,
  "term": 1,
  "url": "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory3/Term1/Book_of_Performance_and_Evaluations/Arabic_prep3_t1_Assmt.pdf",
  "title": "كتاب الأداءات والتقييمات"
 }
]
