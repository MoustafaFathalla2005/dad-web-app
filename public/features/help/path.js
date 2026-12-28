export const paths=['start','students','attendance','exams','lessons','fees','','review','schedule','staff','results','groups','homework','security','teachers','staff','family','progress','bank','books','complaints','ops','leads']
export function guideLink(page,db){
 const id=page===0?(db.guardian?'parents':db.assistant?'assistant':db.faculty?'teacher':db.isAdmin?'start':'student'):paths[page]
 return '<button type="button" class="askBayan" data-op="askBayan">✦ اسأل بيان</button> '+(id?'<a class="guidePath" href="/guide.html#'+id+'" target="_blank" rel="noopener">شرح الخطوات ↗</a>':'')
}
export function examSections(exams,render,card,canEdit){
 const sets=[
  ['امتحانات الدروس والمراجعات',exams.filter(e=>e.lesson)],
  ['الشوامل',exams.filter(e=>e.kind==='comprehensive')],
  ['الامتحانات النهائية',exams.filter(e=>!e.lesson&&e.kind!=='comprehensive')]
 ]
 if(!exams.length)return card('الامتحانات',canEdit?'ابدأ بامتحان جديد. لربطه بدرس انشر الدرس أولًا ثم اختر «امتحان مرتبط».':'لا توجد امتحانات متاحة في هذا الصف حتى الآن.')
 return sets.filter(([,rows])=>rows.length).map(([title,rows])=>card(title,render(rows))).join('')
}
