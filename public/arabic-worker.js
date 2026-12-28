import {env,pipeline} from './bayan-transformers.js'
env.allowLocalModels=false
env.backends.onnx.wasm.numThreads=1
env.backends.onnx.wasm.wasmPaths=self.location.origin+'/'
let generator,percent=-1
self.onmessage=async({data})=>{
 try{
  if(!generator){
   if(data?.file){
    const file=data.file
    if(file.size!==919096585)throw Error()
    const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
    if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!=='d43d836fc5e240df9013733ccd214972c5d21bd9ec47e574e4f1e359cf90aed0')throw Error()
    env.useCustomCache=true
    env.customCache={
     match:async name=>name.endsWith('/onnx/model_q4.onnx')?new Response(file,{headers:{'Content-Length':String(file.size)}}):undefined,
     put:async()=>{}
    }
   }
   generator=await pipeline('text-generation','onnx-community/Qwen3-0.6B-ONNX',{
    revision:'79346d370dfae34801d26993fda9ae2372900fd0',
    dtype:'q4',device:'wasm',session_options:{graphOptimizationLevel:'disabled',enableCpuMemArena:false,enableMemPattern:false},
    progress_callback:x=>{if(x.status==='progress'&&x.file.endsWith('onnx')&&Math.floor(x.progress)>percent)postMessage({progress:percent=Math.floor(x.progress)})}
   })
   postMessage({ready:true})
   return
  }
  const {question}=data
  const messages=[{role:'user',content:'اكتب بالعربية جملة أدبية قصيرة فقط. '+question+' /no_think'}]
  const response=await generator(messages,{max_new_tokens:48,do_sample:false,return_full_text:false})
  const result=response[0].generated_text
  const answer=String(typeof result==='string'?result:result.at(-1).content).split('</think>').at(-1).replace(/[*#]/g,'').trim()
  if(!/[ء-ي]/.test(answer)||/[a-z<>]/i.test(answer))throw Error()
  postMessage({answer})
 }catch(e){postMessage({error:true,kind:e.name})}
}
