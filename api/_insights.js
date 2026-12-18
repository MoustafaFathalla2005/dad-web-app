// A regularized trend fitted to closed months only. Compare against last-value baseline.
const serial=m=>Number(m.slice(0,4))*12+Number(m.slice(5))
const estimate=y=>{
 const mid=(y.length-1)/2,mean=y.reduce((s,v)=>s+v,0)/y.length
 const slope=y.reduce((s,v,i)=>s+(i-mid)*(v-mean),0)/(2+y.reduce((s,_,i)=>s+(i-mid)**2,0))
 return Math.max(0,Math.round(mean+slope*(y.length-mid)))
}
export function forecast(history,month){
 const rows=[]
 for(const item of history.slice(-12).reverse()){
  if(serial(item.month)!==serial(month)-rows.length-1)break
  rows.unshift(item.value)
 }
 const meta={version:'trend-1',samples:rows.length,month}
 if(rows.length<6)return meta
 let trend=0,last=0
 for(let i=3;i<rows.length;i++){
  trend+=Math.abs(estimate(rows.slice(0,i))-rows[i])
  last+=Math.abs(rows[i-1]-rows[i])
 }
 return {...meta,method:trend<last?'اتجاه خطي منتظم':'آخر شهر مغلق',estimate:trend<last?estimate(rows):rows.at(-1),error:Math.round(Math.min(trend,last)/(rows.length-3)),baseline:Math.round(last/(rows.length-3))}
}
export function riskSignals(report){
 const reasons=[]
 const scores=report.attempts.filter(a=>!a.pending&&a.total).slice(0,3)
 if(scores.length>=2&&scores.reduce((s,a)=>s+a.score/a.total,0)/scores.length<0.5)reasons.push('متوسط آخر الاختبارات أقل من ٥٠٪')
 if(report.days.slice(0,5).filter(d=>d.status==='غائب').length>=2)reasons.push('غياب مرتين أو أكثر من آخر ٥ حصص')
 if(report.tasks.filter(t=>t.deadline&&t.deadline<Date.now()).slice(0,5).filter(t=>!t.submitted).length>=2)reasons.push('واجبان متأخران على الأقل من آخر ٥ واجبات')
 return reasons
}