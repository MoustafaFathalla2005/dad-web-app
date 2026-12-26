// Accept MPEG Layer III frames only. Reject truncated streams and trailing content.
export function lessonAudio(data){
 if(typeof data!=='string'||data.length>4000000||!data.length)return false
 const bytes=Buffer.from(data,'base64')
 if(bytes.toString('base64')!==data)return false
 let offset=0,frames=0
 if(bytes.toString('ascii',0,3)==='ID3'){
  if(bytes.length<10||bytes[3]<2||bytes[3]>4)return false
  const size=bytes.subarray(6,10)
  if(size.some(v=>v>127))return false
  offset=10+size.reduce((n,v)=>128*n+v,0)
 }
 while(offset+4<=bytes.length){
  const b=bytes[offset+1],c=bytes[offset+2]
  const version=b>>3&3,rate=c>>4,sampling=c>>2&3
  if(bytes[offset]!==255||(b&224)!==224||(b&6)!==2||version===1||!rate||rate===15||sampling===3)return false
  const kbps=(version===3?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160])[rate]
  const hz=[44100,48000,32000][sampling]/(version===3?1:version===2?2:4)
  offset+=Math.floor((version===3?144000:72000)*kbps/hz)+(c>>1&1)
  frames++
 }
 return frames>=2&&offset===bytes.length
}

// Store one bounded file per exam. Offsets are assigned only on the server.
export function packAudio(body){
 if(!Array.isArray(body.q)||!Array.isArray(body.clips)||body.clips.length!==body.q.length||body.q.length>50)return null
 const chunks=[],slices=[]
 let size=0
 for(const value of [body.audioData??null,...body.clips]){
  if(value===null){slices.push(null);continue}
  if(!lessonAudio(value))return null
  const chunk=Buffer.from(value,'base64')
  slices.push([size,chunk.length])
  size+=chunk.length
  if(size>3000000)return null
  chunks.push(chunk)
 }
 return size?{data:Buffer.concat(chunks).toString('base64'),slices}:null
}
export function readClip(data,slices,index){
 if(!slices)return index===undefined?data:null
 if(index!==undefined&&(!Number.isInteger(index)||index<0))return null
 const slice=slices[index===undefined?0:index+1]
 if(!slice)return null
 const [offset,length]=slice
 const bytes=Buffer.from(data,'base64').subarray(offset,offset+length)
 return bytes.length===length?bytes.toString('base64'):null
}
