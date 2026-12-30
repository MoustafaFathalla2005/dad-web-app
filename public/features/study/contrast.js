import {sample} from './clips.js'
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
// 16 kHz mono. Refuse unreliable recordings before comparing words.
export function recordingIssue(data){
 if(!data||data.length<2400)return 'سجّل الكلمة كاملة بعد بدء التسجيل.'
 let clipped=0,active=0,peak=0
 const levels=[]
 for(let i=0;i+320<=data.length;i+=320){
  let sum=0
  for(let j=i;j<i+320;j++){
   const s=Math.abs(data[j])
   if(!Number.isFinite(s))return 'تعذّرت قراءة التسجيل. أعد المحاولة.'
   peak=Math.max(peak,s)
   if(s>=.99)clipped++
   sum+=s*s
  }
  levels.push(Math.sqrt(sum/320))
 }
 if(clipped>data.length*.012)return 'الصوت مشوّش من شدّة الارتفاع. أبعد الميكروفون قليلًا وأعد التسجيل.'
 if(peak<.018)return 'الصوت منخفض. اقترب من الميكروفون وأعد التسجيل.'
 const max=Math.max(...levels)
 for(const n of levels)if(n>.09*max)active++
 if(active<6)return 'سجّل كلمة واضحة من البداية للنهاية.'
 if(active>100)return 'جرّب كلمة واحدة فقط، واترك لحظة صمت قبلها وبعدها.'
 if(levels.length>20&&levels.sort((a,b)=>a-b)[Math.floor(levels.length*.15)]>.55*max)return 'خلفية التسجيل مرتفعة أو الصوت ثابت. جرّب مكانًا أهدأ.'
 return ''
}
export function compareSound(pcm,reference){
 if(recordingIssue(pcm))return -1
 const data=frames(pcm)
 if(data.length<12)return -1
 if(reference.length!==2)return -1
 const templates=reference.map(frames)
 if(templates.some(row=>row.length<12))return -1
 const scores=templates.map(row=>distance(data,row))
 const best=Math.min(...scores)
 if(!scores.every(Number.isFinite)||best>.145)return -1
 const winner=scores.indexOf(best)
 const gap=Math.abs(scores[0]-scores[1])
 // Each practice pair differs at the onset. Require independent onset
 // agreement before resolving a close whole-word comparison.
 const onset=rows=>rows.slice(0,Math.min(30,Math.ceil(rows.length*.55)))
 const early=templates.map(row=>distance(onset(data),onset(row)))
 const lead=early[1-winner]-early[winner]
 if(lead<-.035)return -1
 if(gap>=.035)return winner
 if(gap>=.014&&gap>=.2*best&&lead>=.025&&best<.16)return winner
 return -1
}
export async function samples(blob){
 const c=new OfflineAudioContext(1,16000,16000)
 const sound=await c.decodeAudioData(await blob.arrayBuffer())
 return sound.getChannelData(0).slice(0,48000)
}
// Only cache synthesized examples, never a learner recording.
const examples=new Map()
export async function reference(text,signal){
 if(signal.aborted)return Promise.reject(Error())
 if(examples.has(text))return examples.get(text)
 try{
  const clip=await sample(text,signal)
  if(clip){
   const pcm=await samples(clip)
   if(!signal.aborted){
    if(examples.size>=4)examples.delete(examples.keys().next().value)
    examples.set(text,pcm)
    return pcm
   }
  }
 }catch{} // Use the existing local synthesizer if the static example is unavailable.
 if(signal.aborted)throw Error()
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
    samples(data.audio).then(pcm=>{
     if(signal.aborted)return reject(Error())
     if(examples.size>=4)examples.delete(examples.keys().next().value)
     examples.set(text,pcm)
     resolve(pcm)
    },reject)
   }
  }
  worker.postMessage({text,speed:.9})
 })
}
