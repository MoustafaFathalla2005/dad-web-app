// BiGRU medium, see nutq-notice.txt
const chars={"<PAD>": 0, "<UNK>": 1, " ": 2, "!": 3, "\"": 4, "(": 5, ")": 6, ",": 7, "-": 8, ".": 9, "/": 10, ":": 11, ";": 12, "[": 13, "]": 14, "«": 15, "»": 16, "،": 17, "؛": 18, "؟": 19, "ء": 20, "آ": 21, "أ": 22, "ؤ": 23, "إ": 24, "ئ": 25, "ا": 26, "ب": 27, "ة": 28, "ت": 29, "ث": 30, "ج": 31, "ح": 32, "خ": 33, "د": 34, "ذ": 35, "ر": 36, "ز": 37, "س": 38, "ش": 39, "ص": 40, "ض": 41, "ط": 42, "ظ": 43, "ع": 44, "غ": 45, "ػ": 46, "ؼ": 47, "ؽ": 48, "ؾ": 49, "ؿ": 50, "ـ": 51, "ف": 52, "ق": 53, "ك": 54, "ل": 55, "م": 56, "ن": 57, "ه": 58, "و": 59, "ى": 60, "ي": 61, "ً": 62, "ٌ": 63, "ٍ": 64, "َ": 65, "ُ": 66, "ِ": 67, "ّ": 68, "ْ": 69, "ٓ": 70, "ٰ": 71, "پ": 72, "چ": 73, "ڤ": 74, "گ": 75, "…": 76}
const marks=["", "ً", "ٌ", "ٍ", "َ", "ُ", "ِ", "ًّ", "ٌّ", "ٍّ", "َّ", "ُّ", "ِّ", "ْ", "ٓ", "ٰ"]
export async function vocalize(text,ort){
 const units=text.match(/.[\u064b-\u0652\u0670]*/gsu)||[]
 const session=await ort.InferenceSession.create('/tashkil.onnx',{executionProviders:['wasm']})
 let result=''
 try{
  while(units.length){
   let n=Math.min(units.length,320)
   if(n<units.length)while(n>220&&!/\s/u.test(units[n-1]))n--
   const part=units.splice(0,n)
   const tensor=a=>new ort.Tensor('int64',BigInt64Array.from(a,BigInt),[1,n])
   const {output}=await session.run({
    input_chars:tensor(part.map(x=>chars[x[0]]??1)),
    input_hints:tensor(part.map(x=>Math.max(0,marks.indexOf(x.slice(1).replace(/(.)ّ/u,'ّ$1')))))
   })
   const predictions=part.map((_,i)=>{
    const scores=output.data.subarray(i*16,i*16+16)
    return marks[scores.indexOf(Math.max(...scores))]||''
   })
   for(const [i,x] of part.entries()){
    let vowel=predictions[i]
    const prior=part[i-1]?.slice(1)||predictions[i-1]||''
    if(x.length!==1||!/[ء-غف-ي]/u.test(x)||'اىآ'.includes(x))vowel=''
    if(x==='ل'&&part[i-1]==='ا'&&/[تثدذرزسشصضطظلن]/u.test(part[i+1]||'')&&vowel==='ْ')vowel=''
    if(((x==='ي'&&prior.endsWith('ِ'))||(x==='و'&&prior.endsWith('ُ')))&&
       (vowel==='ْ'||!/[ء-غف-ي]/u.test(part[i+1]||'')&&/[ًٌٍ]/u.test(vowel)))vowel=''
    result+=x+vowel
   }
   output.dispose()
  }
  return result
 }finally{await session.release()}
}
