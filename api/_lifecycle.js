// Count a student once per month across general and group subscriptions.
export function paidMonths(s){
 const paid=new Set()
 for(const [key,value] of Object.entries(s.fees||{})){
  if(typeof value!=='number'||value<=0||/^(due|discount):/.test(key))continue
  const month=key.split(':').pop()
  if(/^\d{4}-(0[1-9]|1[0-2])$/.test(month))paid.add(month)
 }
 return [...paid].sort()
}
export function renewals(students,month){
 const previous=new Date(Date.parse(month+'-01T00:00Z')-86400000).toISOString().slice(0,7)
 let base=0,renewed=0
 for(const s of students){
  const periods=paidMonths(s)
  if(periods.includes(previous)){
   base++
   if(periods.includes(month))renewed++
  }
 }
 return {base,renewed,previous}
}
export function linkLead(db,rows,b){
 const request=rows.find(r=>r.id===b.item)
 if(!request||typeof b.student!=='string')return false
 const links=db.admissionLinks??=[]
 const current=links.find(x=>x.request===request.id)
 if((current?.student||'')!==b.prior)return false
 if(b.student){
  if(request.state!=='confirmed'||!db.students.some(s=>s.id===b.student&&s.g===request.grade))return false
  if(links.some(x=>x!==current&&x.student===b.student))return false
 }
 db.admissionLinks=links.filter(x=>x!==current)
 if(b.student)db.admissionLinks.push({request:request.id,student:b.student})
 return true
}
export function milestones(db,request){
 const id=db.admissionLinks?.find(x=>x.request===request.id)?.student
 const pupil=id&&db.students.find(s=>s.id===id)
 if(!pupil)return {id:id||''}
 const since=new Date(request.created).toLocaleDateString('sv-SE',{timeZone:'Africa/Cairo'})
 const months=paidMonths(pupil).filter(m=>m>=since.slice(0,7))
 const attended=Object.entries(pupil.days||{}).some(([key,v])=>v==='حاضر'&&key.slice(-10)>=since)
 return {id,name:pupil.name,attended,first:months[0],months:months.length}
}
