// Display order never changes the answer indices used by the grader.
export function order(items,seed){
 const result=items.map((item,index)=>({item,index}))
 if(!seed)return result
 let n=2166136261
 for(const c of seed)n=Math.imul(n^c.charCodeAt(0),16777619)
 for(let i=result.length-1;i>0;i--){
  n=(Math.imul(n,1664525)+1013904223)>>>0
  const j=Math.floor((n/4294967296)*(i+1))
  ;[result[i],result[j]]=[result[j],result[i]]
 }
 return result
}
export function answersOf(form,questions){
 const data=new FormData(form)
 return questions.map((q,i)=>{
  const v=data.get('a'+i)
  return q.options.length?v===null?null:Number(v):v
 })
}
export function pendingDraft(storage,student,exam,attempt){
 const key='bayan.pending.'+[student,exam.id,attempt.start].join('.')
 const remove=()=>{try{storage().removeItem(key)}catch{}}
 function restore(now,choose){
  try{
   const entry=JSON.parse(storage().getItem(key))
   if(!entry)return
   const {answers,base}=entry
   if(attempt.end||now>=attempt.start+60000*exam.minutes||!Array.isArray(answers)||answers.length!==exam.q.length||
    !answers.every((v,i)=>exam.q[i].options.length?v===null||Number.isInteger(v)&&v>=0&&v<exam.q[i].options.length:typeof v==='string'&&v.length<=1200)||
    JSON.stringify(answers)===JSON.stringify(attempt.draft)){remove();return}
   if(JSON.stringify(base)!==JSON.stringify(attempt.draft)&&!choose()){remove();return}
   return answers
  }catch{return}
 }
 function stage(answers){
  try{storage().setItem(key,JSON.stringify({answers,base:attempt.draft}));return true}catch{return false}
 }
 function confirm(answers){
  attempt.draft=answers
  try{
   const entry=JSON.parse(storage().getItem(key))
   if(!entry)return
   if(JSON.stringify(entry.answers)===JSON.stringify(answers))remove()
   else stage(entry.answers)
  }catch{}
 }
 return {stage,restore,confirm,remove}
}
export function questionStats(exam,students){
 const attempts=students.map(s=>s.work[exam.id]).filter(a=>a?.end&&a.answers)
 return exam.q.flatMap((q,i)=>{
  if(!q.options.length||!attempts.length)return []
  const missed=attempts.filter(a=>a.answers[i]!==q.key).length
  return [{text:q.text,number:i+1,missed,total:attempts.length}]
 }).sort((a,b)=>b.missed-a.missed)
}
