import * as ort from '/ort.wasm.min.mjs'
import {Mp3Encoder} from '/mp3-encoder.js'
import {encode} from '/features/study/phones.js'
ort.env.wasm.numThreads=1
ort.env.wasm.wasmPaths=location.origin+'/'
const ints=a=>new ort.Tensor('int64',BigInt64Array.from(a,BigInt),[1,a.length])
const scalar=x=>new ort.Tensor('float32',Float32Array.of(x),[1])
self.onmessage=async({data:{text,speed,mode,conversation=false}})=>{
 try{
  if(mode==='marks'){
   const {vocalize}=await import('/features/study/tashkil.js')
   return postMessage({marked:await vocalize(text,ort)})
  }
  if(conversation)text=text.replace(/([^،؛.؟!\n]{36,})[،؛]/gu,'$1.')
  const parts=text.match(/[^.؟!\n]+[.؟!]?/gu)?.flatMap(s=>{
   const spans=[]
   for(const word of s.match(/\S+/gu)||[]){
    if(!spans.length||spans.at(-1).length+word.length>150)spans.push(word)
    else spans[spans.length-1]+=' '+word
   }
   return spans
  }).filter(s=>/[ء-غف-ي]/u.test(s))||[]
  if(!parts.length||text.length>1500||parts.length>60)throw Error('اكتب نصًا عربيًا لا يزيد على ١٥٠٠ حرف و٦٠ جملة.')
  const inputs=parts.map(encode)
  // Keep examples measured, and leave a longer pause after a question.
  const cadence=parts.map(s=>{
   const bare=s.replace(/[ً-ْٰ]/gu,'')
   if(/[؟!]/u.test(bare))return {pace:.97,pitch:-.045,pause:10800}
   if(/^(مثال|مثلا|لاحظ|تأمل|جرّب|جرب)/u.test(bare))return {pace:.93,pitch:-.075,pause:9200}
   if(bare.endsWith('.'))return {pace:1,pitch:-.09,pause:7800}
   return {pace:1,pitch:-.09,pause:4200}
  })
  const session=await ort.InferenceSession.create('/nutq.onnx',{executionProviders:['wasm']})
  const mp3=new Mp3Encoder(1,24000,48),buffers=[]
  for(const [i,{tokens,stress,duration}] of inputs.entries()){
   postMessage({progress:(i+1)+' / '+inputs.length})
   const {audio}=await session.run({tokens:ints(tokens),stress:ints(stress),duration_override:ints(duration),
    voice:new ort.Tensor('int64',BigInt64Array.of(0n),[1]),speed:scalar(conversation?speed*cadence[i].pace:speed),pitch_shift:scalar(conversation?cadence[i].pitch:-.145),pitch_range:scalar(conversation?.94:.78)})
   const samples=audio.data
   let peak=0
   for(const v of samples)peak=Math.max(peak,Math.abs(v))
   if(!(peak>1e-5))throw Error('لم يتكوّن صوت واضح. راجع التشكيل.')
   const pcm=new Int16Array(samples.length+(conversation?cadence[i].pause:7200))
   for(let j=0;j<samples.length;j++)pcm[j+1200]=Math.round(23000*samples[j]/peak*(conversation?Math.min(1,j/120,(samples.length-j-1)/180):1))
   audio.dispose()
   for(let j=0;j<pcm.length;j+=1152)buffers.push(mp3.encodeBuffer(pcm.subarray(j,j+1152)))
  }
  buffers.push(mp3.flush())
  postMessage({audio:new Blob(buffers,{type:'audio/mpeg'})})
 }catch(e){postMessage({error:/^[ء-ي]/.test(e.message)?e.message:'تعذّر تشغيل المحرك. تأكد من الاتصال وحدّث المتصفح أو ارفع MP3.'})}
}
