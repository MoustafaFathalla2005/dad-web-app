/** One-month incremental cash flow. Inputs are whole piastres and integer percentage points. */
function bounded(value,min,max){
 if(!Number.isSafeInteger(value)||value<min||value>max)throw Error('راجع حدود الأعداد وقيم المصروفات')
}
const sum=values=>values.reduce((a,b)=>a+b,0)
const best=(rows,score)=>rows.reduce((a,b)=>score(b)>score(a)?b:a)

// Take only the fraction of a scenario needed to fill the tail.
export function lowerTail(values,weights,mass=10){
 bounded(mass,1,100)
 let remaining=mass,total=0
 for(const i of values.map((_,i)=>i).sort((a,b)=>values[a]-values[b])){
  const take=Math.min(remaining,weights[i])
  total+=take*values[i];remaining-=take
  if(!remaining)return total/mass
 }
 throw Error('راجع أوزان السيناريوهات')
}

export function compareCapacity(input){
 const {price,variable,fixed,capacity,limit,loss,demand,weights}=input
 for(const n of [price,variable,loss])bounded(n,0,100000000)
 bounded(fixed,0,110000000)
 bounded(capacity,1,50);bounded(limit,1,3)
 if(demand.length!==3||weights.length!==3)throw Error('استخدم ثلاثة سيناريوهات')
 for(const n of demand)bounded(n,0,1000)
 for(const n of weights)bounded(n,1,98)
 if(sum(weights)!==100)throw Error('مجموع الاحتمالات لازم يساوي ١٠٠٪')
 if(demand[0]>demand[1]||demand[1]>demand[2])throw Error('رتّب الطلب من الأقل إلى الأعلى')
 const margin=price-variable
 const expected=values=>sum(values.map((v,i)=>v*weights[i]))/100
 const rows=Array.from({length:limit+1},(_,groups)=>{
  const seats=groups*capacity
  const served=demand.map(n=>Math.min(n,seats))
  const values=served.map(n=>n*margin-fixed*groups)
  const worst=Math.min(...values)
  return {groups,values,mean:expected(values),worst,eligible:worst>=-loss,
   tail:lowerTail(values,weights),shortage:expected(demand.map((n,i)=>n-served[i])),
   lossChance:sum(weights.filter((_,i)=>values[i]<0))}
 })
 const valid=rows.filter(row=>row.eligible)
 const oracle=demand.map((_,i)=>Math.max(...valid.map(x=>x.values[i])))
 for(const row of valid){
  row.regret=Math.max(...oracle.map((v,i)=>v-row.values[i]))
  row.dominated=valid.some(x=>x.mean>=row.mean&&x.tail>=row.tail&&x.shortage<=row.shortage&&
   (x.mean>row.mean||x.tail>row.tail||x.shortage<row.shortage))
 }
 const chosen=best(valid,x=>x.mean)
 const worstChoice=best(valid,x=>x.worst)
 const regretChoice=best(valid,x=>-x.regret)
 const breakEven=fixed===0&&margin>=0?0:margin>0?Math.ceil(fixed/margin):null
 return {rows,chosen,worstChoice,regretChoice,breakEven,
  information:Math.max(0,expected(oracle)-chosen.mean)}
}

// Reoptimise instead of extrapolating a derivative across integer capacity changes.
export function sensitivity(input){
 const adjust=(price,variable,fixed,demand)=>compareCapacity({...input,price,variable,fixed,demand}).chosen
 const {price,variable,fixed,demand}=input
 return [
  adjust(price,variable,fixed,demand.map(x=>Math.floor(x*8/10))),
  adjust(Math.floor(price*9/10),variable,fixed,demand),
  adjust(price,variable,Math.ceil(fixed*11/10),demand)
 ]
}

// A pilot produces either a strong or a weak signal. Keep the original feasible set
// in both branches so that better information never silently relaxes the loss cap.
export function pilotValue(input,likelihood){
 const {rows,chosen}=compareCapacity(input)
 if(likelihood.length!==3)throw Error('راجع احتمالات الاستطلاع')
 for(const n of likelihood)bounded(n,0,100)
 const valid=rows.filter(x=>x.eligible)
 const branches=[true,false].map(strong=>{
  const joint=input.weights.map((w,i)=>w*(strong?likelihood[i]:100-likelihood[i]))
  const mass=sum(joint)
  if(!mass)return null
  const gain=row=>sum(row.values.map((v,i)=>v*joint[i]))
  const decision=best(valid,gain)
  return {probability:mass/10000,posterior:joint.map(v=>v/mass),groups:decision.groups,
   weighted:gain(decision)/10000}
 })
 return {branches,value:Math.max(0,sum(branches.map(x=>x?.weighted??0))-chosen.mean)}
}

// Three reciprocal judgments: mean vs downside, mean vs service, downside vs service.
// For a 3x3 reciprocal matrix, normalized row geometric means give its principal vector.
export function priorities(rows,ratios){
 if(ratios.length!==3||ratios.some(x=>!Number.isFinite(x)||x<1/9||x>9))throw Error('راجع المقارنات')
 const [a,b,c]=ratios
 const raw=[Math.cbrt(a*b),Math.cbrt(c/a),Math.cbrt(1/(b*c))]
 const weights=raw.map(x=>x/sum(raw))
 const cycle=Math.cbrt(a*c/b)
 const inconsistency=Math.max(0,(cycle+1/cycle-2)/(2*.58))
 if(inconsistency>.10)return {inconsistency,weights}
 const choices=rows.filter(x=>x.eligible&&!x.dominated)
 const columns=[x=>x.mean,x=>x.tail,x=>-x.shortage].map(f=>{
  const values=choices.map(f),low=Math.min(...values),range=Math.max(...values)-low
  return x=>range?(f(x)-low)/range:0
 })
 const score=x=>sum(columns.map((f,i)=>weights[i]*f(x)))
 return {inconsistency,weights,choice:best(choices,score)}
}

// Discrete budget of adverse shocks. The same shock applies to every demand
// scenario; the loss ceiling must hold in every admissible state.
export function robustCapacity(input,budget){
 bounded(budget,0,3)
 const base=compareCapacity(input)
 const states=[]
 for(let mask=0;mask<8;mask++){
  const shocks=[1,2,4].filter(bit=>mask&bit)
  if(shocks.length>budget)continue
  const stressed={...input,
   demand:mask&1?input.demand.map(n=>Math.floor(n*8/10)):input.demand,
   price:mask&2?Math.floor(input.price*9/10):input.price,
   fixed:mask&4?Math.ceil(input.fixed*11/10):input.fixed}
  states.push({mask,rows:compareCapacity(stressed).rows})
 }
 const rows=base.rows.map((row,i)=>{
  const adverse=best(states,state=>-state.rows[i].mean)
  const floor=Math.min(...states.map(state=>state.rows[i].worst))
  return {groups:i,guaranteed:adverse.rows[i].mean,mask:adverse.mask,floor,eligible:floor>=-input.loss}
 })
 const chosen=best(rows.filter(r=>r.eligible),x=>x.guaranteed)
 return {rows,chosen,states:states.length,tradeoff:base.chosen.mean-base.rows[chosen.groups].mean}
}
