// Arabic phonetics adapted for the browser from Nutq / tiny_voca_ar. See /nutq-notice.txt.
const consonants={"ء": "ʔ", "أ": "ʔ", "إ": "ʔ", "ؤ": "ʔ", "ئ": "ʔ", "ب": "b", "ت": "t", "ث": "θ", "ج": "dʒ", "ح": "ħ", "خ": "x", "د": "d", "ذ": "ð", "ر": "r", "ز": "z", "س": "s", "ش": "ʃ", "ص": "sˤ", "ض": "dˤ", "ط": "tˤ", "ظ": "ðˤ", "ع": "ʕ", "غ": "ɣ", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "و": "w", "ي": "j", "ة": "t"}
const specials={"هذا": "haːðaː", "هذه": "haːðihi", "هذان": "haːðaːni", "هذين": "haːðajni", "هؤلاء": "haːʔulaːʔi", "ذلك": "ðaːlika", "ذلكم": "ðaːlikum", "تلك": "tilka", "لكن": "laːkin", "لكنه": "laːkinnahu", "لكنها": "laːkinnahaː", "لكنني": "laːkinnaniː", "لكني": "laːkinniː", "أولئك": "ʔulaːʔika", "هكذا": "haːkaðaː", "الله": "ʔallˤaːh", "والله": "wallˤaːhi", "بالله": "billaːhi", "لله": "lillaːhi", "الرحمن": "ʔarraħmaːn", "إله": "ʔilaːh", "طه": "tˤaːhaː", "داود": "daːwuːd", "عمرو": "ʕamr", "مئة": "miʔa", "مائة": "miʔa"}
const alphabet=["<pad>", "<bos>", "<eos>", "<sp>", "<unk>", ",", ".", "?", "!", ";", ":", "…", "b", "d", "dʒ", "dˤ", "f", "h", "j", "k", "l", "lˤ", "m", "n", "q", "r", "s", "sˤ", "t", "tˤ", "w", "x", "z", "ð", "ðˤ", "ħ", "ɣ", "ʃ", "ʔ", "ʕ", "θ", "a", "i", "u", "aː", "iː", "uː", "ɑ", "ɑː"]

const short={'َ':'a','ُ':'u','ِ':'i'},nun={'ً':'a','ٌ':'u','ٍ':'i'}
const vowel=p=>/^[aiuɑ]ː?$/.test(p)
const heavy=p=>['sˤ','dˤ','tˤ','ðˤ','q','lˤ'].includes(p)
function word(raw,first,previous){
 const letters=raw.match(/[ء-غف-يٱ][ً-ْٰ]*/gu)||[]
 const bare=letters.map(x=>x[0]).join('')
 const out=[]
 let i=0
 if(/^[وفبك]ال/.test(bare)){
  out.push(consonants[bare[0]],short[letters[0][1]]||(bare[0]==='ب'?'i':'a'));i++
 }
 if(/^[اٱ]/.test(bare)&&!first&&previous.length){
  if(previous.at(-1).endsWith('ː'))previous[previous.length-1]=previous.at(-1)[0]
  else if(!vowel(previous.at(-1)))previous.push('i')
 }
 if(specials[bare]){
  const phones=specials[bare].match(/dʒ|[sdtðl]ˤ|[a-zʔʕħθðʃɣ]ː?/gu)
  return !first&&bare.startsWith('ال')?phones.slice(2):phones
 }
 if(/^(?:[اٱ]ل|لل)/.test(bare.slice(i))){
  if(bare[i]==='ل')out.push('l','i')
  else if(first&&!i)out.push('ʔ','a')
  i+=2
  if('تثدذرزسشصضطظلن'.includes(bare[i])){
   if(bare[i]!=='ل'&&!letters[i].includes('ّ'))letters[i]+='ّ'
  }else out.push('l')
 }else if(/^[اٱ]/.test(bare)){
  if(first)out.push('ʔ',short[letters[0][1]]||'i')
  i++
 }
 for(;i<letters.length;i++){
  const mark=letters[i],c=mark[0],last=out.at(-1)
  if(c==='آ'){out.push('ʔ','aː');continue}
  if(c==='ا'||c==='ى'){
   if(last==='a')out[out.length-1]='aː'
   else if(!letters[i-1]?.includes('ً')&&bare[i-1]!=='و')out.push('aː')
   continue
  }
  if((c==='و'&&last==='u'||c==='ي'&&last==='i')&&mark.length===1){out[out.length-1]+='ː';continue}
  if(!consonants[c])continue
  out.push(consonants[c])
  if(mark.includes('ّ'))out.push(consonants[c])
  if(mark.includes('ٰ'))out.push('aː')
  const t=nun[mark.match(/[ًٌٍ]/u)?.[0]],v=short[mark.match(/[َُِ]/u)?.[0]]
  if(t)out.push(t,'n')
  else if(v)out.push(v)
  else if('أإ'.includes(c)&&mark.length===1)out.push(c==='إ'?'i':'a')
 }
 return out
}
function accent(ps){
 const vowels=ps.map((p,i)=>vowel(p)?i:-1).filter(i=>i>=0)
 const weight=vowels.map((i,j)=>Math.min(3,1+Number(ps[i].endsWith('ː'))+Math.max(0,(vowels[j+1]??ps.length+1)-i-2)))
 return vowels.at(vowels.length===1||weight.at(-1)===3?-1:weight.at(-2)>=2||vowels.length===2?-2:-3)
}
export function encode(text){
 const phones=['<bos>'],stress=[0]
 const add=(p,n=0)=>{phones.push(p);stress.push(n)}
 for(const part of text.normalize('NFC').replace(/ـ/g,'').match(/[^،,؛;:.؟?!…]+[،,؛;:.؟?!…]?/gu)||[]){
  const words=[]
  for(const raw of part.match(/[ء-غف-يٱً-ْٰ]+/gu)||[]){
   const ps=word(raw,!words.length,words.at(-1)||[])
   if(ps.length)words.push(ps)
  }
  for(const [i,ps] of words.entries()){
   if(i)add('<sp>')
   const stressed=accent(ps)
   ps.forEach((p,j)=>{
    if((p==='a'||p==='aː')&&(heavy(ps[j-1])||heavy(ps[j+1])||['x','ɣ','r'].includes(ps[j-1])))p='ɑ'+p.slice(1)
    add(p,Number(j===stressed))
   })
  }
  const end=part.at(-1)
  if(/[،,؛;:.؟?!…]/u.test(end))add(({'،':',','؛':';','؟':'?'})[end]||end)
 }
 add('<eos>')
 const tokens=phones.map(p=>alphabet.indexOf(p))
 if(tokens.includes(-1)||tokens.length>500||tokens.length<3)throw Error('راجع الحروف وقسّم النص إلى عبارات أقصر.')
 const duration=tokens.map(()=>-1)
 if(/^\s*[ء-غف-ي][َُِ][اوي]?[.؟!]?\s*$/u.test(text)&&vowel(phones[2])){
  duration[2]=phones[2].endsWith('ː')?24:12
  if(phones[1]==='b')duration[1]=3
 }
 return {tokens,stress,duration}
}
