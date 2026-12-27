// Whisper Tiny multilingual, Arabic transcription only. No audio leaves this worker.
import * as ort from '/ort.wasm.min.mjs'
ort.env.wasm.numThreads=1
ort.env.wasm.wasmPaths=location.origin+'/'
const tensor=(data,dims)=>new ort.Tensor('float32',data,dims)
function features(signal){
 const mel=x=>x<1000?x*.015:15+Math.log(x/1000)*27/Math.log(6.4)
 const hz=m=>m<15?m/.015:1000*Math.pow(6.4,(m-15)/27)
 const centers=Array.from({length:82},(_,i)=>hz(i*mel(8000)/81))
 const filters=centers.slice(1,-1).map((c,i)=>{
  const l=centers[i],r=centers[i+2],row=[]
  for(let k=Math.ceil(l/40);k<=Math.floor(r/40);k++)
   row.push([k,2*Math.min((40*k-l)/(c-l),(r-40*k)/(r-c))/(r-l)])
  return row
 })
 const sin=new Float32Array(201*400),cos=new Float32Array(sin.length)
 for(let k=0;k<=200;k++)for(let n=0;n<400;n++){
  const phase=Math.PI*n/200,w=.5-.5*Math.cos(phase)
  sin[k*400+n]=w*Math.sin(phase*k);cos[k*400+n]=w*Math.cos(phase*k)
 }
 const bins=new Float32Array(201),out=new Float32Array(80*3000).fill(-10)
 let peak=-10
 const x=new Float32Array(400)
 for(let t=0;t<Math.min(3000,(signal.length+200)/160);t++){
  for(let j=0;j<400;j++)x[j]=signal[Math.abs(t*160+j-200)]||0
  for(let k=0;k<=200;k++){
   let a=0,b=0
   for(let j=0;j<400;j++){a+=x[j]*cos[k*400+j];b+=x[j]*sin[k*400+j]}
   bins[k]=a*a+b*b
  }
  for(let i=0;i<80;i++){
   let p=0
   for(const [k,w] of filters[i])p+=bins[k]*w
   out[i*3000+t]=Math.log10(Math.max(1e-10,p));peak=Math.max(peak,out[i*3000+t])
  }
 }
 for(let i=0;i<out.length;i++)out[i]=(Math.max(peak-8,out[i])+4)/4
 return tensor(out,[1,80,3000])
}
const model=name=>ort.InferenceSession.create('/hear-'+name+'.onnx',{executionProviders:['wasm']})
self.onmessage=async({data})=>{
 try{
  const pcm=data.pcm
  if(!pcm?.length||pcm.length>480000||pcm.reduce((n,x)=>n+x*x,0)/pcm.length<1e-6)throw Error('الصوت منخفض. أعد التسجيل في مكان هادئ.')
  const {tokens,suppress}=await (await fetch('/hear-vocab.json')).json()
  const input=features(pcm)
  const encoder=await model('encoder')
  const encoded=await encoder.run({input_features:input})
  input.dispose()
  const hidden=Object.values(encoded)[0]
  await encoder.release()
  const decoder=await model('decoder')
  const past={},ids=[50258,50272,50359,50363],result=[]
  for(const name of decoder.inputNames)if(name.startsWith('past_key_values.'))past[name]=tensor(new Float32Array(0),[1,6,0,64])
  for(let step=0;step<Math.min(74,12+Math.ceil(pcm.length/1400));step++){
   const next=await decoder.run({...past,encoder_hidden_states:hidden,
    input_ids:new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length]),
    use_cache_branch:new ort.Tensor('bool',Uint8Array.of(step?1:0),[1])})
   const scores=next.logits.data.subarray(-51865)
   for(const i of suppress)scores[i]=-Infinity
   if(!step)scores[220]=-Infinity
   let best=50257
   for(let i=0;i<50257;i++)if(scores[i]>scores[best])best=i
   next.logits.dispose()
   if(best===50257)break
   if(result.length>3&&result.slice(-3).every(i=>i===best))break
   result.push(best);ids.splice(0,ids.length,best)
   for(const name in past){
    const update=next[name.replace('past_key_values.','present.')]
    if(step&&name.includes('.encoder.')){update?.dispose();continue}
    past[name].dispose();past[name]=update
   }
  }
  const text=new TextDecoder().decode(Uint8Array.from(result.map(i=>tokens[i]).join(''),x=>x.charCodeAt(0))).trim()
  postMessage({text})
 }catch(e){postMessage({error:/^[ء-ي]/u.test(e.message)?e.message:'لم تكتمل معالجة الصوت. جرّب الكتابة أو أعد المحاولة.'})}
}
