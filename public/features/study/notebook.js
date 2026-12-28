import {concept,courses,linkIdeas,sourceQuiz} from './curriculum.js'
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
export function storyboard(rows,title,goal,level){
 const first=rows[0]
 if(!first)return []
 const unit=concept(courses,title+' '+rows.map(x=>x.text).join(' '))
 const result=[]
 const push=(kind,text,page,draw=false)=>result.push({kind,text,page,draw})
 push('هدف الدرس',goal.trim()||'نتعلم اليوم '+title+'، ثم نطبّق ما تعلمناه على سؤال.',first.page)
 for(const row of rows){
  push('من الدرس',row.text,row.page)
  const linked=linkIdeas(row.text)
  if(level!=='quick'&&linked!==row.text)push('العلاقة بين الأفكار',linked,row.page)
 }
 if(unit&&level!=='quick'){
  push('تبسيط',unit[1],null)
  push('مثال إضافي',unit[2],null,unit[0]==='مساحة المستطيل')
  push('فكّر قبل الإجابة',unit[3],null)
  push('تفسير الحل',unit[5],null)
 }else{
  const q=rows.map(r=>({...sourceQuiz(r.text),page:r.page})).find(x=>x.prompt)
  if(q){push('اختبر نفسك',q.prompt,q.page);push('راجع إجابتك',q.reason,q.page)}
 }
 if(level==='deep')push('تطبيق','اكتب مثالًا من عندك، واشرح خطواتك لزميلك. ثم قارن تفسيرك بالنص الأصلي.',null)
 return result
}
function paint(canvas,x,i,total,title,progress){
 const c=canvas.getContext('2d')
 const wash=c.createLinearGradient(0,0,960,540)
 wash.addColorStop(0,'#0b2734');wash.addColorStop(1,'#12574e')
 c.fillStyle=wash;c.fillRect(0,0,960,540)
 c.fillStyle='#85e7c643';c.fillRect(64,95,832,2)
 for(let n=0;n<total;n++){
  c.fillStyle=n===i?'#ffd989':n<i?'#8ae6ca':'#ffffff33'
  c.fillRect(896-(n+1)*832/total,23,832/total-5,5)
 }
 c.direction='rtl';c.textAlign='right';c.font='bold 30px sans-serif';c.fillStyle='#ffd989'
 c.fillText(title.slice(0,50),895,73,575)
 c.fillStyle='#89e3c4';c.fillText(x.kind||'مراجعة',275,73,210)
 if(x.draw){
  for(let n=0;n<15;n++){
   c.fillStyle=n<Math.floor(progress*20)?'#ffcf75':'#29645a'
   c.fillRect(310+n%5*70,243+Math.floor(n/5)*58,64,53)
  }
 }
 c.save();c.translate(0,26*(1-Math.min(1,progress*6))**2);c.globalAlpha=.35+.65*Math.min(1,progress*7)
 c.fillStyle='#fff';c.font='bold 34px sans-serif'
 const lines=['']
 for(const word of x.text.split(' ')){
  if(c.measureText(lines.at(-1)+' '+word).width>800&&lines.at(-1))lines.push('')
  lines[lines.length-1]+=' '+word
 }
 for(const [j,line] of lines.slice(0,6).entries())c.fillText(line+(j===5&&lines.length>6?'…':''),895,148+j*53,820)
 c.restore()
 if(lines.length<=3&&!x.draw){
  c.save();c.textAlign='center'
  if(/فكّر|اختبر/.test(x.kind)){
   c.lineWidth=10;c.strokeStyle='#ffce80';c.beginPath()
   c.arc(480,366,58,-Math.PI/2,2*Math.PI*(1-progress)-Math.PI/2);c.stroke()
   c.fillStyle='#fff';c.font='bold 50px sans-serif';c.fillText('؟',480,383)
  }else{
   const terms=[...new Set(x.text.match(/[ء-ي]{3,}/gu)||[])].filter(w=>!['على','إلى','التي','الذي','هذا','هذه','وهو'].includes(w))
   const words=terms.sort((a,b)=>b.length-a.length).slice(0,3).sort((a,b)=>x.text.indexOf(a)-x.text.indexOf(b))
   c.font='bold 33px sans-serif'
   words.forEach((term,j)=>{
    const center=480+(words.length-1)*134-j*268
    const t=Math.max(0,Math.min(1,(progress-.07-j*.18)*6))
    c.globalAlpha=.15+.85*t
    c.fillStyle=t===1?'#bbefdc':'#fff'
    c.beginPath();c.roundRect(center-118,320+15*(1-t),236,88,22);c.fill()
    c.fillStyle='#123745';c.fillText(term,center,375+15*(1-t),208)
   })
  }
  c.restore()
 }
 c.font='26px sans-serif';c.fillStyle='#9adfc8'
 c.fillText('بيان   ·   '+(x.page?'ص '+x.page:'تدريب إضافي')+'   ·   '+(i+1)+' من '+total,895,490)
 c.fillRect(960*(1-progress),528,960*progress,12)
}
export function notebook(anchor,title,rows,questions){
 if(!anchor)return
 const base=highlights(rows,title),box=document.createElement('details')
 box.className='studyNotebook'
 box.innerHTML='<summary>✦ استوديو الدرس · ملخص وخريطة وفيديو</summary><small>مقتطفات من الدرس حتى ١٢ فكرة. راجع الصفحة الأصلية، خصوصًا في الملفات المصوّرة.</small><div class="actions"></div><div class="studyOutput"></div>'
 anchor.after(box)
 const out=box.lastElementChild,dialog=box.closest('dialog')
 const observer=new MutationObserver(()=>{if(!box.isConnected)cleanup()})
 observer.observe(dialog,{childList:true})
 function cleanup(){observer.disconnect();stop();dispose()}
 let stop=()=>{},dispose=()=>{}
 function show(mode){
  let ideas=base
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
   const panel=node('details','')
   panel.className='shareOptions'
   node('summary','بناء شرح صوتي · الهدف والأمثلة والأسئلة',panel)
   const goal=node('input','',node('label','هدف الدرس',panel))
   goal.placeholder='ماذا سيتعلم الطالب؟';goal.maxLength=140
   const level=node('select','',node('label','طريقة الشرح',panel))
   for(const [k,v] of [['guided','شرح ومثال وتدريب'],['quick','مراجعة سريعة'],['deep','شرح وتطبيق مستقل']])level.add(new Option(v,k))
   const chosen=base.map((row,j)=>{
    const label=node('label','',panel),c=node('input','',label)
    c.type='checkbox';c.checked=j<3;label.append(' ص '+row.page+' · '+head(row))
    return c
   })
   const drafts=node('div','',panel)
   const create=()=>{
    const selection=base.filter((_,j)=>chosen[j].checked)
    if(!selection.length){caption.textContent='اختر فكرة واحدة على الأقل';return}
    ideas=storyboard(selection,title,goal.value,level.value)
    drafts.replaceChildren();i=0;draw()
    node('small','راجع المشاهد قبل التصدير. الأمثلة الإضافية من مكتبة التدريب. إعادة البناء تستبدل التعديلات.',drafts)
    ideas.forEach((row,j)=>{
     const area=node('textarea','',node('label',(j+1)+' · '+row.kind,drafts))
     area.value=row.text;area.maxLength=600
     area.oninput=()=>{row.text=area.value.trim();row.draw=false;i=j;draw()}
    })
   }
   const build=button('بناء المشاهد',create,panel)
   panel.insertBefore(build,drafts)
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
    if(ideas.some(x=>!x.text)){status.textContent='أكمل نص كل مشهد قبل التصدير';return}
    if(voice&&ideas.some(x=>!/[ء-ي]/.test(x.text))){status.textContent='التعليق يحتاج نصًا عربيًا في كل مشهد';return}
    panel.inert=true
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
      controls.hidden=false;panel.inert=false;draw()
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
      duration+=voice?clips[j].duration+(/فكّر|اختبر/.test(ideas[j].kind)?4:1):6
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
    }catch{release();controls.hidden=false;panel.inert=false;status.textContent='تعذر التجهيز على هذا الجهاز.'}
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
