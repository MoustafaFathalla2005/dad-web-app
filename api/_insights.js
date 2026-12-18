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
// Replay the full selection procedure without exposing the target to model selection.
export function evaluateForecast(history,month){
 const past=history.filter(x=>x.month<month).sort((a,b)=>a.month.localeCompare(b.month))
 const trials=[]
 let next=serial(month)
 for(let i=past.length-1;i>=0&&trials.length<6;i--){
  const target=past[i]
  if(serial(target.month)!==--next)break
  const result=forecast(past.slice(0,i),target.month)
  if(result.estimate==null)break
  trials.push({month:target.month,error:Math.abs(target.value-result.estimate),baseline:Math.abs(target.value-past[i-1].value)})
 }
 const count=trials.length
 if(!count)return {count}
 const mean=k=>Math.round(trials.reduce((sum,x)=>sum+x[k],0)/count)
 const error=mean('error'),baseline=mean('baseline')
 return {count,error,baseline,review:count>=3&&error>baseline}
}
export {riskSignals} from '../public/core.js'
