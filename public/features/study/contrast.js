// Compare two prompted words, locally. A closer spectrum isn't a pronunciation grade.
function frames(data){
 let peak=0
 for(const x of data)peak=Math.max(peak,Math.abs(x))
 if(peak<.012)return []
 const start=Math.max(0,data.findIndex(x=>Math.abs(x)>peak*.04)-640)
 const out=[]
 const bands=[180,280,400,540,720,935,1190,1490,1850,2270,2770,3350,4040,4850,5800,6890]
 const gains=bands.map(f=>2*Math.cos(2*Math.PI*f/16000))
 const win=Float32Array.from({length:320},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/319))
 for(let n=start;n+320<data.length&&n<start+10400;n+=160){
  const v=Float32Array.from(win,(w,i)=>w*(data[n+i]-.96*(data[n+i-1]||0))/peak)
  const power=gains.map(k=>{
   let a=0,b=0
   for(const s of v){const t=s+k*a-b;b=a;a=t}
   return Math.log(1e-5+Math.max(0,a*a+b*b-k*a*b))
  })
  const avg=power.reduce((s,x)=>s+x,0)/power.length
  if(avg< -10)continue
  const norm=Math.hypot(...power.map(x=>x-avg))
  if(norm>.01)out.push(power.map(x=>(x-avg)/norm))
 }
 return out
}
function distance(a,b){
 let prev=Array(b.length+1).fill(Infinity);prev[0]=0
 for(const frame of a){
  const next=[Infinity]
  b.forEach((vec,j)=>{
   const cost=1-frame.reduce((sum,v,i)=>sum+v*vec[i],0)
   next[j+1]=cost+Math.min(prev[j],prev[j+1]+.06,next[j]+.06)
  })
  prev=next
 }
 return prev.at(-1)/(a.length+b.length)
}
export function compareSound(pcm,reference){
 const data=frames(pcm)
 if(data.length<12)return -1
 const scores=reference.map(x=>distance(data,frames(x)))
 const best=Math.min(...scores)
 if(!scores.every(Number.isFinite)||best>.29||Math.abs(scores[0]-scores[1])<.035)return -1
 return scores.indexOf(best)
}
export async function samples(blob){
 const c=new OfflineAudioContext(1,16000,16000)
 const sound=await c.decodeAudioData(await blob.arrayBuffer())
 return sound.getChannelData(0).slice(0,48000)
}
export function reference(text,signal){
 return new Promise((resolve,reject)=>{
  const worker=new Worker('/voice-worker.js',{type:'module'})
  const stop=()=>{clearTimeout(timer);worker.terminate();reject(Error())}
  const timer=setTimeout(stop,100000)
  signal.addEventListener('abort',stop,{once:true})
  worker.onerror=stop
  worker.onmessage=({data})=>{
   if(data.error)return stop()
   if(data.audio){
    clearTimeout(timer);worker.terminate();signal.removeEventListener('abort',stop)
    resolve(samples(data.audio))
   }
  }
  worker.postMessage({text,speed:.9})
 })
}
