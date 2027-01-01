// Only public endpoints. Never emit response bodies or directory entries into Actions logs.
import {setTimeout as wait} from 'node:timers/promises'
const origin='https://bayan-arabic-school.vercel.app'
const directory={method:'POST',headers:{'Content-Type':'application/json','X-Bayan':'1'},body:JSON.stringify({op:'directory'})}
const checks=[
 ['Attachment scanner','/api/school',{...directory,body:JSON.stringify({op:'scanHealth'})},async r=>(await r.json()).ready===true],
 ['Arabic entry','/',{},async r=>(await r.text()).includes('dir="rtl"')],
 ['Voice example','/features/study/sample-26.mp3',{},async r=>r.headers.get('content-type')?.startsWith('audio/mpeg')&&(await r.arrayBuffer()).byteLength>128],
 ['Study module','/features/study/tutor.js',{},async r=>(await r.text()).includes('export function tutor(')],
 ['Directory API','/api/school',directory,async r=>Object.hasOwn(await r.json(),'contacts')]
]
for(const [label,path,options,valid] of checks){
 for(let attempt=1;attempt<=2;attempt++){
  const start=Date.now()
  try{
   const r=await fetch(origin+path,{...options,signal:AbortSignal.timeout(12000),redirect:'error'})
   if(r.status!==200||!await valid(r))throw Error()
   console.log(label,'OK',Date.now()-start,'ms')
   break
  }catch{
   if(attempt===2){console.error('::error::'+label+' failed twice');process.exitCode=1}
   else{console.warn('::warning::'+label+' retrying');await wait(5000)}
  }
 }
}
