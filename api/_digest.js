import {day} from '../public/core.js'
export function digest(db,bookings,health,now=Date.now()){
 const since=now-7*86400000
 const items=db.deskItems||[]
 const waiting=items.filter(x=>x.state==='انتظار')
 const stats={
  bookings,openTickets:(db.complaints||[]).filter(c=>!c.closed).length,
  pending:waiting.length,overdue:waiting.filter(x=>x.date<day()).length,
  exams:(db.exams||[]).filter(e=>!e.closed).length,
  lessons:(db.lessons||[]).filter(l=>l.at>=since).length,
  movements:(db.financeLog||[]).filter(x=>x.at>=since).length,
  backup:health?.healthy===true?'سليم':health?.healthy===false?'يحتاج مراجعة':'غير متاح'
 }
 const message=['بيان · '+day(),'حجوزات جديدة '+stats.bookings+' · شكاوى مفتوحة '+stats.openTickets,
 'مهام وطلبات معلقة '+stats.pending+' · متأخرة '+stats.overdue,'امتحانات غير مغلقة '+stats.exams,
 'آخر ٧ أيام · دروس '+stats.lessons+' · حركات مالية '+stats.movements,'فحص النسخ · '+stats.backup].join('\n')
 return {version:1,stats,message}
}
