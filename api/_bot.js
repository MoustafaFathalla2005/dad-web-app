export function intent(raw){
 const original=raw.trim()
 if(!original||original.length>100)return ''
 if(/^[a-f0-9]{32}$/.test(original))return original
 const q=original.toLowerCase().replace(/[ً-ْـ؟?!،.]/g,'').replace(/[أإآ]/g,'ا').replace(/\s+/g,' ').trim()
 if(/^(ايقاف|وقف|الغاء|stop|\/stop)$/.test(q))return 'إيقاف'
 if(/^(فكرني|ذكرني|تفعيل التذكير|\/remind)$/.test(q))return '/remind'
 if(/^(وقف التذكير|الغاء التذكير|\/mute)$/.test(q))return '/mute'
 if(/^(ملخص|اشعارات|اشعاراتي|\/status)$/.test(q))return 'ملخص'
 if(/^(تقرير|تقرير الاسبوع|ولادي|اولادي|\/week)$/.test(q))return '/week'
 if(/^(\/start|\/help|مساعدة|مساعده|اهلا|ازيك|القائمة|القائمه)$/.test(q))return '/help'
 if(/^(\/exams|امتحاناتي)$/.test(q)||/(امتحان|اختبار|كويز)/.test(q))return '/exams'
 if(/بكر[هة]|غدا|\/tomorrow/.test(q))return 'غدا'
 if(/النهارد[هة]|اليوم|\/today/.test(q))return 'اليوم'
 if(/مواعيد|معاد|ميعاد|جدول|حصص|حصتي|حص[ةه]|\/schedule/.test(q))return 'مواعيدي'
 return ''
}
export const help='أهلاً بيك في بيان 👋\nجرّب «عندي إيه بكرة؟» أو «حصتي إمتى؟» أو «عندي امتحان إمتى؟».\nفكرني · ملخص صباحي أثناء الربط\nتقرير · آخر أسبوع لولي الأمر\nوقف التذكير · إيقاف الملخص الصباحي\nإيقاف · فصل الحساب\nللربط افتح جرس الإشعارات وأرسل الكود خلال خمس دقائق. لا ترسل كلمة المرور.'
const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Cairo',dateStyle:'short',timeStyle:'short',hourCycle:'h23'})
export const cairo=ms=>clock.format(ms).replace(' ','T')
export function examsFor(profile,now){
 const student=!profile.teacher&&!profile.assistant&&profile.students[0]
 return profile.exams.filter(e=>!e.closed&&e.opens>now&&!student?.work?.[e.id]?.end)
 .map(e=>({when:cairo(e.opens),duration:e.minutes,exam:true}))
}
export function weekly(children,now){
 if(!children)return 'التقرير متاح لحساب ولي الأمر المرتبط فقط.'
 return 'آخر ٧ أيام · حسب ترتيب الأبناء في بيان\n'+children.map((child,i)=>{
  const grades=child.attempts.filter(a=>a.at>=now-604800000&&a.at<=now&&!a.pending)
  const tasks=child.tasks.filter(t=>t.at>=now-604800000&&t.at<=now&&t.submitted)
  return 'الابن '+(i+1)+' · نتائج منشورة '+grades.length+' · تسليمات '+tasks.length
 }).join('\n')+'\nراجع التفاصيل من حسابك في بيان.'
}
