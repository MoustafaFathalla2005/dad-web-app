// Fixed synthetic examples only. Generated locally with the bundled Nutq voice.
const samples=[
 "دَلَّ",
 "ضَلَّ",
 "عَلَم",
 "أَلَم",
 "سَارَ",
 "صَارَ",
 "تِين",
 "طِين",
 "كَلْب",
 "قَلْب",
 "حَال",
 "هَال",
 "ثَمَر",
 "سَمَر",
 "خَالٍ",
 "غَالٍ",
 "بَال",
 "مَال",
 "رَاحَ",
 "لَاحَ",
 "ظَلَّ",
 "ذَلَّ",
 "فَاتَ",
 "بَاتَ",
 null,
 "زَلَّ",
 "عادَ سامي إلى البيتِ. ماذا قرأَ اليومَ؟"
]
export async function sample(text,signal){
 const id=samples.indexOf(text)
 if(!text||id<0)return null
 const response=await fetch('/features/study/sample-'+id+'.mp3',{signal})
 if(!response.ok)return null
 const audio=await response.blob()
 return audio.type.startsWith('audio/mpeg')&&audio.size>128?audio:null
}
