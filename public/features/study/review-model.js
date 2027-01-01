// Each label is a later published score for the same lesson. No names, audio,
// private answers, or data from other learners enter the fit.
const DAY=86400000
const features=(ratio,gap)=>[1,2*ratio-1,Math.log1p(Math.min(90,gap/DAY))/Math.log(91)]
const predict=(w,x)=>1/(1+Math.exp(-(w[0]+w[1]*x[1]+w[2]*x[2])))

function fit(rows){
 const w=[0,0,0]
 for(let epoch=0;epoch<100;epoch++){
  const gradient=[0,0,0]
  for(const {x,y} of rows){
   const residual=predict(w,x)-y
   for(let j=0;j<3;j++)gradient[j]+=residual*x[j]
  }
  for(let j=0;j<3;j++)w[j]-=.6*(gradient[j]/rows.length+(j ? .02*w[j] : 0))
  // Increasing the previous score cannot reduce the estimate. Waiting
  // longer cannot improve it without a new observation.
  w[1]=Math.max(0,w[1]);w[2]=Math.min(0,w[2])
 }
 return w
}

export function trainReview(history){
 const prior=new Map(),pairs=[]
 for(const {lesson,end,ratio} of [...history].sort((a,b)=>a.end-b.end)){
  const prev=prior.get(lesson.id)
  if(prev&&end>prev.end)pairs.push({end,x:features(prev.ratio,end-prev.end),last:prev.ratio,y:ratio})
  prior.set(lesson.id,{end,ratio})
 }
 const sample=pairs.slice(-200)
 const status={count:sample.length,active:false}
 if(sample.length<24)return status
 const boundary=sample[Math.floor(sample.length*.75)].end
 const train=sample.filter(r=>r.end<boundary),test=sample.filter(r=>r.end>=boundary)
 if(train.length<16||test.length<6)return status
 const w=fit(train)
 const average=train.reduce((s,r)=>s+r.y,0)/train.length
 const error=fn=>test.reduce((sum,r)=>sum+(fn(r)-r.y)**2,0)/test.length
 const loss=error(r=>predict(w,r.x))
 const reference=Math.min(error(r=>r.last),error(()=>average))
 Object.assign(status,{loss,reference,heldOut:test.length})
 if(loss+.002>=reference)return status
 const final=fit(sample)
 return {...status,active:true,estimate:(score,gap)=>predict(final,features(score,gap))}
}
