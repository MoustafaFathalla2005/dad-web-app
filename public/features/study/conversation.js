import {esc} from '../../shared/html.js'
import {studyIndex} from './search.js'

export function conversation(rows){
 const search=studyIndex(rows)
 let previous=[],cursor=0
 return (query,remember=false)=>{
  const q=query.trim()
  if(q.length<3)return []
  if(/^(المزيد|كمل|كمّل|مثال آخر|مثال تاني|وضح أكثر)[؟! ]*$/.test(q)){
   const hits=previous.slice(cursor,cursor+2)
   if(remember)cursor+=hits.length
   return hits
  }
  const hits=search(q,8).map(x=>x.item)
  if(remember){previous=hits;cursor=2}
  return hits.slice(0,2)
 }
}
export function attachConversation(rows,source){
 const ask=document.querySelector('#askBook'),output=document.querySelector('#citations')
 const chat=conversation(rows),turns=[]
 function draw(commit){
  const q=ask.value.trim()
  const hits=chat(q,commit)
  const answer=hits.length?hits.map(item=>'<p>'+source(item)+'</p>').join(''):'<p>لم أجد مقطعًا آخر يجيب عن السؤال. جرّب كلمة من الدرس.</p>'
  if(commit&&q.length>=3){
   turns.push('<article><b>'+esc(q)+'</b>'+answer+'</article>')
   if(turns.length>4)turns.shift()
   ask.value=''
  }
  output.innerHTML=turns.slice().reverse().join('')
  if(!commit&&q.length>=3)output.insertAdjacentHTML('afterbegin',answer)
 }
 ask.oninput=()=>draw(false)
 ask.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();draw(true)}}
 document.querySelector('#askSend').onclick=()=>draw(true)
 document.querySelector('#askMore').onclick=()=>{ask.value='المزيد';draw(true)}
}

export function multipleChoice(item,rows,position){
 const options=[item.key]
 for(const row of rows){
  for(const word of row.text.match(/\p{L}[\p{L}\p{M}]{3,}/gu)||[]){
   if(!item.text.includes(word)&&!options.includes(word))options.push(word)
   if(options.length===4){
    const correct=(position+1)%4
    options.unshift(...options.splice(4-correct))
    return {...item,prompt:'أكمل من نص الدرس «'+item.text.replaceAll(item.key,'……')+'»',options,correct}
   }
  }
 }
 return item
}
