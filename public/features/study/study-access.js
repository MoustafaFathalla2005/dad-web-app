// Exam state is independent of the grade/group selected in the browser.
export function inAttempt(exams,student,now=Date.now()){
 return (exams||[]).some(e=>{
  const attempt=student?.work?.[e.id]
  return Boolean(attempt?.start&&!attempt.end&&!e.closed&&now<Number(attempt.start)+Number(e.minutes)*60000)
 })
}
export function allowStudy(db,now=Date.now()){
 if(!db||db.login||db.guardian||db.independent)return false
 if(db.isAdmin)return true
 if(db.teacher||db.assistant)return !!db.levels?.length
 return db.students?.length===1&&!inAttempt(db.exams,db.students[0],now)
}
