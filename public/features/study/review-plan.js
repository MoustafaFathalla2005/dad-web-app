import {trainReview} from './review-model.js'
// Each five-minute block has a smaller marginal benefit on the same topic.
// Equal block costs allow exact greedy allocation for this separable objective.
export function allocateReview(candidates,minutes){
 if(!Number.isInteger(minutes)||minutes<5||minutes>60||minutes%5)throw RangeError('وقت المراجعة من ٥ إلى ٦٠ دقيقة')
 const allocations=candidates.map(item=>({...item,minutes:0}))
 for(let left=minutes;left>0;left-=5){
  let winner,top=0
  for(const item of allocations){
   if(item.minutes>=20)continue
   const gain=item.priority/(1+item.minutes/5)
   if(gain>top){top=gain;winner=item}
  }
  if(!winner)break
  winner.minutes+=5
 }
 return allocations.filter(x=>x.minutes>0)
}

export function reviewPlan(exams,student,lessons,now=Date.now()){
 const available=new Map(lessons.map(l=>[l.id,l]))
 const latest=new Map(),history=[]
 for(const e of exams){
  const a=student.work?.[e.id],lesson=available.get(e.lesson)
  if(!lesson||(lesson.owner||'F')!==(e.owner||'F')||!a?.end||a.withheld||a.pending)continue
  const count=e.q?.length||e.count
  if(!Number.isFinite(a.end)||a.end>now||!Number.isInteger(count)||count<1||
   !Number.isFinite(a.score)||a.score<0||a.score>count)continue
  const ratio=a.score/count
  history.push({lesson,end:a.end,ratio})
  if(latest.get(e.lesson)?.end>=a.end)continue
  const interval=ratio<.5?1:ratio<.7?3:7
  const due=a.end+interval*86400000
  const late=Math.floor((now-due)/86400000)
  // Bounded urgency is a scheduling heuristic, not a fitted recall probability.
  const priority=(2-ratio)*(1+Math.min(2,Math.max(0,late)/interval))
  latest.set(e.lesson,{lesson,end:a.end,due,ratio,late,priority})
 }
 const model=trainReview(history)
 const choices=[...latest.values()].filter(x=>x.due<=now)
 if(model.active)for(const item of choices){
  item.estimate=model.estimate(item.ratio,now-item.end)
  item.priority*=1+.25*(1-item.estimate)
 }
 choices.sort((a,b)=>b.priority-a.priority||a.due-b.due)
 return {choices,model}
}
export function reviewQueue(...args){
 return reviewPlan(...args).choices
}
