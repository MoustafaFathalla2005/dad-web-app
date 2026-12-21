// Local TF-IDF retrieval with word and character n-gram features.
// Return excerpts verbatim. No account information or remote inference is used.
const stop=new Set('في من عن علي الي كيف ما متي هو هي هل اي وضح اشرح اريد يعني عايز لو سمحت ليه لي عليا ازاي متي شرح ممكن فين مثال عند وما دا ده يتم قبل بعد اكتب'.split(' '))
function words(text){
 return String(text??'').normalize('NFKD').toLowerCase().replace(/[\p{M}ـ]/gu,'').replace(/ى/g,'ي').replace(/ة/g,'ه')
 .split(/[^\p{L}\p{N}]+/u).map(w=>w.replace(/^و?ال(?=.{3})/u,'')).filter(w=>w.length>1&&!stop.has(w))
}
export const retrievalVersion='arabic-tfidf-1'
function features(text,trigrams){
 const counts=new Map()
 const add=(k,w)=>counts.set(k,Math.min(3,(counts.get(k)||0)+w))
 for(const word of words(text)){
  add(word,2)
  if(trigrams&&word.length>=4)for(let n=0;n<word.length-2;n++)add('~'+word.slice(n,n+3),.48)
 }
 return counts
}
export function studyIndex(records,{trigrams=true}={}){
 const df=new Map()
 const rows=records.map(item=>{
  const vec=features(item.title+' '+item.title+' '+item.text,trigrams)
  for(const k of vec.keys())df.set(k,(df.get(k)||0)+1)
  return {item,vec}
 })
 const weight=vec=>{
  let size=0
  for(const [k,v] of vec){
   const x=v*(1+Math.log((rows.length+1)/(1+(df.get(k)||0))))
   size+=x*x
   vec.set(k,x)
  }
  const length=Math.sqrt(size)||1
  for(const [k,v] of vec)vec.set(k,v/length)
  return vec
 }
 for(const row of rows)weight(row.vec)
 return (input,limit=3)=>{
  const query=weight(features(input,trigrams)),results=[]
  if(!query.size)return []
  for(const {item,vec} of rows){
   let score=0,match=0
   for(const [k,v] of query)if(vec.has(k)){
    score+=v*vec.get(k)
    match+=k.startsWith('~')?.4:1
   }
   if(score>=.075&&match>=1)results.push({item,score})
  }
  return results.sort((a,b)=>b.score-a.score).slice(0,limit)
 }
}
export function excerpts(title,text,query='',limit=3){
 const sentences=(text.match(/[^.!؟؛\n]+[.!؟؛]?/gu)||[]).map(x=>x.trim()).filter(Boolean)
 if(!sentences.length)return []
 const rows=sentences.map((s,i)=>({id:i,title:'',text:s}))
 const hits=studyIndex(rows)(query||title+' '+text,limit)
 const selected=hits.length?hits.map(x=>x.item):rows.slice(0,1)
 return selected.sort((a,b)=>a.id-b.id).map(x=>x.text)
}
