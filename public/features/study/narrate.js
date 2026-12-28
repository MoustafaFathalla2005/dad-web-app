import {shortSpeech} from './curriculum.js'
export async function narrate(ctx,ideas,status,signal){
 const worker=new Worker('/voice-worker.js',{type:'module'})
 const clips=[]
 try{
  for(const item of ideas){
   if(signal.aborted)throw Error()
   status.textContent='تجهيز التعليق الصوتي '+(clips.length+1)+' من '+ideas.length
   const blob=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error()),90000)
    const done=value=>{clearTimeout(timer);value?resolve(value):reject(Error())}
    signal.addEventListener('abort',()=>done(),{once:true})
    worker.onerror=()=>done()
    worker.onmessage=({data})=>{
     if(data.error)done()
     else if(data.marked)worker.postMessage({text:data.marked,speed:.94})
     else if(data.audio)done(data.audio)
    }
    worker.postMessage({text:shortSpeech(item.text),mode:'marks'})
   })
   clips.push(await ctx.decodeAudioData(await blob.arrayBuffer()))
  }
 }finally{worker.terminate()}
 return clips
}
