import {esc} from '../../shared/html.js'
export function rewards(student,exams,tasks){
 const done=exams.filter(e=>student.work?.[e.id]?.end)
 const homework=tasks.filter(t=>student.submissions?.[t.id])
 const points=done.length*10+homework.length*5
 const badge=points>=100?'نجم الاجتهاد':points>=50?'مثابر':points?'بداية موفّقة':'خطوتك الأولى'
 return {points,badge}
}
export function progressCard(student,exams,tasks,lessons){
 const {points,badge}=rewards(student,exams,tasks)
 const start=Date.now()-7*86400000
 const goal=exams.filter(e=>student.work?.[e.id]?.end>=start).length+tasks.filter(t=>student.submissions?.[t.id]?.at>=start).length
 const index=Math.floor(Date.now()/86400000)%lessons.length
 const lesson=lessons[index]
 return '<article class="card"><h2>'+badge+' · '+points+' نقطة</h2><p>١٠ نقاط لكل امتحان مسلّم و٥ لكل واجب. النقاط للتشجيع ولا تغيّر الدرجات.</p>'+
 '<p>هدف آخر ٧ أيام · '+goal+' من ٣ تسليمات للواجبات والامتحانات</p><progress max="3" value="'+Math.min(goal,3)+'"></progress>'+
 (lesson?'<p>تدريب اليوم · اقرأ «'+esc(lesson.title)+'» ثم اكتب فكرته الأساسية في جملتين.</p><button data-op="nav" data-id="'+(lesson.review?7:4)+'">فتح '+(lesson.review?'المراجعات':'الدروس')+'</button>':'')+'</article>'
}
export function certificatePicker(people){
 return '<form id="certificates"><label>سبب التقدير<input required maxlength="110" name="reason" value="الاجتهاد والمثابرة في الدراسة"></label><button type="button" data-op="selectAwards">تحديد الكل</button><div class="relations">'+people.map(p=>'<label class="bankLine"><input type="checkbox" value="'+esc(p.id)+'" name="award">'+esc(p.name)+'</label>').join('')+'</div><button class="primary">معاينة الشهادات</button></form>'
}
export function certificateSheets(people,reason,grade,teacher){
 if(!people.length)throw Error('اختر طالبًا واحدًا على الأقل.')
 return '<div class="certPrint"><button data-op="print">طباعة أو حفظ PDF</button><small>اختر الورق الأفقي من نافذة الطباعة. اطبع كل شهادة في صفحة مستقلة.</small>'+
 people.map(p=>'<section class="award"><img src="/dad.svg" width="62" height="62" alt="بيان"><h2>شهادة تقدير</h2><p>تُمنح هذه الشهادة إلى</p><h1>'+esc(p.name)+'</h1><b>'+esc(grade)+'</b><p>تقديرًا لـ'+esc(reason.trim())+'</p><p>'+esc(teacher)+' · '+new Date().toLocaleDateString('ar-EG')+'</p></section>').join('')+'</div>'
}
