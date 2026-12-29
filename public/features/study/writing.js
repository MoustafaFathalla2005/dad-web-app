// Short, original exercises. Structural hints only, never a mark or a curriculum citation.
const exercises=[
 ['صِف شيئًا في فصلك بجملة قصيرة.','اذكر لونه أو حجمه.'],
 ['اكتب عن شيء تحبّه في بيتك.','لماذا تحبّه؟'],
 ['صِف حيوانًا شاهدته.','أضف حركة أو صوتًا.'],
 ['احكِ عن مرة ساعدت فيها صديقًا.','كيف انتهى الموقف؟'],
 ['اكتب رسالة شكر قصيرة لمعلمك.','اذكر موقفًا محددًا ثم اختم بتحية.'],
 ['تخيّل أنك قطرة ماء. احكِ بداية رحلتك.','رتّب حدثين بكلمتي «ثم» و«أخيرًا».'],
 ['صِف شارعك بعد المطر.','اجمع بين مشهد وصوت وأثرهما فيك.'],
 ['اكتب افتتاحية قصة تبدأ بصوت غامض.','أضف مفاجأة صغيرة وسؤالًا يشوّق القارئ.'],
 ['اقترح طريقة لتقليل هدر الماء في المدرسة.','اربط اقتراحك بسبب ونتيجة متوقعة.'],
 ['قارن القراءة الورقية بالقراءة الرقمية.','اذكر ميزة لكل منهما وسبب تفضيلك.'],
 ['اكتب عن مكان مألوف بعيون زائر جديد.','وظّف صورة بيانية ثم بيّن أثرها.'],
 ['هل تكفي سرعة الوصول إلى المعلومة لفهمها؟ اكتب رأيك.','قدّم شاهدًا واعرض اعتراضًا ثم ردّ عليه.']
]
export function writingWorkshop(grade){
 const index=Number.isInteger(grade)&&exercises[grade]?grade:0
 const [idea,detail]=exercises[index],min=index<3?2:index<6?4:index<9?6:8
 let draft='',step=1
 function respond(text){
  const line=text.trim(),words=line.match(/[ء-ي]+[ء-يً-ْ]*/gu)||[]
  if(words.length<min)return {message:'جرّب جملة عربية من '+min+' كلمات على الأقل. '+idea}
  if(step===1){
   draft=line;step++
   return {message:'٢ من ٣ · '+detail+' أعد كتابة النص بعد الإضافة.',draft}
  }
  if(line===draft)return {message:'لم يتغيّر النص بعد. '+detail,draft}
  const hints=[]
  if(!/[.؟!…][»"”)]?$/.test(line))hints.push('اختم بعلامة ترقيم مناسبة.')
  if(words.some((word,i)=>word===words[i-1]))hints.push('لاحظت كلمتين متتاليتين متطابقتين. هل قصدت التكرار؟')
  if(index>5&&!/[.؟!،؛].*?\S/u.test(line))hints.push('جرّب الفصل بين أفكارك بعلامات الترقيم.')
  return {done:true,message:'٣ من ٣ · كتبت '+words.length+' كلمة. '+hints.join(' ')+' اقرأ النص بصوتك وراجع المعنى مع معلمك. لم تُرسل المسودة ولم تُحتسب درجة.'}
 }
 return {idea:'١ من ٣ · '+idea+' اكتب هنا أو استخدم الميكروفون.',respond}
}
