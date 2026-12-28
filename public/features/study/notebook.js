import {narrate} from './narrate.js'
import {studyIndex} from './search.js'
import {speakButton} from './reading.js'
import {esc} from '../../shared/html.js'

export function highlights(rows,title){
 const unique=[...new Map([...rows].reverse().map(r=>[r.text,r])).values()].reverse()
 const rank=studyIndex(unique)(title+' '+unique.slice(0,48).map(x=>x.text).join(' '),unique.length)
 const byPage=new Map()
 for(const {item} of rank.concat(unique.map(item=>({item}))))if(!byPage.has(item.page))byPage.set(item.page,item)
 const selected=[...new Set([...byPage.values(),...rank.map(x=>x.item),...unique])].slice(0,12)
 return selected.sort((a,b)=>unique.indexOf(a)-unique.indexOf(b))
}
const head=x=>x.text.split(' ').slice(0,4).join(' ')
function paint(canvas,x,i,total,title,progress){
 const c=canvas.getContext('2d')
 c.fillStyle='#103d39';c.fillRect(0,0,960,540)
 c.direction='rtl';c.textAlign='right';c.font='bold 30px sans-serif';c.fillStyle='#ffd989'
 c.fillText(title.slice(0,50),895,73,820)
 c.save();c.translate(0,26*(1-Math.min(1,progress*6))**2);c.globalAlpha=.35+.65*Math.min(1,progress*7)
 c.fillStyle='#fff';c.font='bold 34px sans-serif'
 const lines=['']
 for(const word of x.text.split(' ')){
  if(c.measureText(lines.at(-1)+' '+word).width>800&&lines.at(-1))lines.push('')
  lines[lines.length-1]+=' '+word
 }
 for(const [j,line] of lines.slice(0,6).entries())c.fillText(line+(j===5&&lines.length>6?'…':''),895,148+j*53,820)
 c.restore();c.font='26px sans-serif';c.fillStyle='#9adfc8'
 c.fillText('بيان   ·   ص '+x.page+'   ·   '+(i+1)+' من '+total,895,490)
 c.fillRect(960*(1-progress),528,960*progress,12)
}
export function notebook(anchor,title,rows,questions){
 if(!anchor)return
 const ideas=highlights(rows,title),box=document.createElement('details')
 box.className='studyNotebook'
 box.innerHTML='<summary>✦ استوديو الدرس · ملخص وخريطة وفيديو</summary><small>مقتطفات من الدرس حتى ١٢ فكرة. راجع الصفحة الأصلية، خصوصًا في الملفات المصوّرة.</small><div class="actions"></div><div class="studyOutput"></div>'
 anchor.after(box)
 const out=box.lastElementChild,dialog=box.closest('dialog')
 const observer=new MutationObserver(()=>{if(!box.isConnected)cleanup()})
 observer.observe(dialog,{childList:true})
 function cleanup(){observer.disconnect();stop();dispose()}
 let stop=()=>{},dispose=()=>{}
 function show(mode){
  stop();dispose();out.replaceChildren()
  const node=(tag,text,parent=out)=>{
   const e=document.createElement(tag);e.textContent=text;parent.append(e);return e
  }
  const button=(text,fn,parent)=>{const b=node('button',text,parent);b.type='button';b.onclick=fn;return b}
  if(mode==='جدول'){
   const table=node('table','')
   for(const line of [['الفكرة','النص','ص'],...ideas.map(x=>[head(x),x.text,x.page])]){
    const tr=table.insertRow()
    for(const v of line)node(table.rows.length===1?'th':'td',v,tr)
   }
  }else if(mode==='خريطة'){
   node('strong',title)
   for(const page of new Set(ideas.map(x=>x.page))){
    const branch=node('details','');node('summary','ص '+page,branch);branch.open=true
    for(const x of ideas.filter(x=>x.page===page)){
     const leaf=node('details','',branch);node('summary',head(x),leaf);node('p',x.text,leaf)
    }
   }
  }else if(mode==='اختبرني'){
   const quiz=questions.filter(x=>x.options).slice(0,8)
   if(!quiz.length)node('p','لا توجد بدائل كافية. استخدم «اختبرني» في المعلّم الصوتي.')
   for(const q of quiz){
    const group=node('article','');node('strong',q.prompt,group)
    const result=node('p','',group);result.role='status'
    q.options.forEach((v,j)=>button(v,()=>{result.textContent=j===q.correct?'أحسنت · ص '+q.page+' — '+q.text:'راجع ص '+q.page+' وحاول مرة أخرى'},group))
   }
  }else if(mode==='عرض وفيديو'){
   const canvas=node('canvas','');canvas.width=960;canvas.height=540
   const caption=node('p',''),controls=node('div','');controls.className='actions'
   let i=0,frame,rec,stream,closed=false
   function draw(){paint(canvas,ideas[i],i,ideas.length,title,1);caption.textContent=ideas[i].text}
   draw()
   button('السابق',()=>{i=Math.max(0,i-1);draw()},controls)
   button('التالي',()=>{i=Math.min(ideas.length-1,i+1);draw()},controls)
   const status=node('small','فيديو نصّي صامت · ٦ ثوانٍ لكل فكرة. اترك النافذة مفتوحة أثناء التجهيز.')
   const cancel=new AbortController()
   let ctx
   const release=()=>{stream?.getTracks().forEach(t=>t.stop());if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{})}
   dispose=()=>{closed=true;cancel.abort();cancelAnimationFrame(frame);if(rec?.state==='recording')rec.stop();release()}
   if(!canvas.captureStream||!window.MediaRecorder?.isTypeSupported('video/webm'))return void(status.textContent='العرض متاح. تصدير الفيديو يحتاج متصفحًا يدعم WebM.')
   button('تصدير فيديو',()=>exportVideo(false),controls)
   button('فيديو بصوت عربي',()=>exportVideo(true),controls)
   async function exportVideo(voice){
    const chunks=[]
    try{
     controls.hidden=true
     let clips=[],dest
     if(voice){
      ctx=new AudioContext();await ctx.resume()
      clips=await narrate(ctx,ideas,status,cancel.signal)
      if(closed)return
      dest=ctx.createMediaStreamDestination()
     }
     stream=canvas.captureStream(12)
     if(dest)stream.addTrack(dest.stream.getAudioTracks()[0])
     rec=new MediaRecorder(stream,{mimeType:'video/webm'})
     rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
     rec.onstop=()=>{
      release();if(closed)return
      controls.hidden=false;draw()
      if(!chunks.length){status.textContent='تعذر حفظ الفيديو';return}
      const a=node('a',voice?'تحميل الفيديو بالصوت':'تحميل الفيديو الصامت');a.download='Bayan.webm';a.href=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}))
      const prev=dispose;dispose=()=>{URL.revokeObjectURL(a.href);prev()}
      status.textContent='تم التجهيز'
     }
     status.textContent='جارٍ التسجيل. اترك النافذة ظاهرة.'
     rec.start()
     const now=()=>voice?ctx.currentTime:performance.now()/1000
     const start=now()
     let duration=0
     const ends=ideas.map((_,j)=>{
      if(voice){
       const src=ctx.createBufferSource();src.buffer=clips[j];src.connect(dest);src.start(start+duration+.35)
      }
      duration+=voice?clips[j].duration+1:6
      return duration
     })
     function tick(){
      if(closed||rec.state!=='recording')return
      const elapsed=now()-start
      const j=ends.findIndex(end=>elapsed<end)
      const begin=ends[j-1]||0
      const pos=j<0?ideas.length:j+(elapsed-begin)/(ends[j]-begin)
      if(pos>=ideas.length){rec.stop();return}
      i=Math.floor(pos);caption.textContent=ideas[i].text
      paint(canvas,ideas[i],i,ideas.length,title,pos-i)
      frame=requestAnimationFrame(tick)
     }
     tick()
    }catch{release();controls.hidden=false;status.textContent='تعذر التجهيز على هذا الجهاز.'}
   }
  }else{
   out.innerHTML=ideas.map(x=>'<p><small>ص '+esc(String(x.page))+'</small> '+esc(x.text)+'</p>').join('')
   stop=speakButton(out,()=>ideas.map(x=>x.text).join('. ').slice(0,400),undefined,'استمع لأول ٤٠٠ حرف')
  }
 }
 for(const mode of ['ملخص','جدول','خريطة','اختبرني','عرض وفيديو']){
  const b=document.createElement('button');b.textContent=mode;b.type='button'
  b.onclick=()=>show(mode);box.querySelector('.actions').append(b)
 }
 box.ontoggle=()=>{if(!box.open){stop();dispose();out.replaceChildren()}else if(!out.childNodes.length)show('ملخص')}
 dialog.addEventListener('close',cleanup,{once:true})
}
