import {empty,act,day} from '../public/core.js'
export function preview(role){
 const month=day().slice(0,7)
 const demo=empty();demo.permissions=['roll','slot','lesson','grade'];demo.primary={levels:[6]};demo.assistantName='مساعد تجريبي'
 act(demo,'T',{op:'add',g:6,fee:250,names:['سلمى حسن','عمر أحمد','نور علي','يوسف طارق','آية محمد','مريم شريف','كريم عادل','ملك خالد']})
 demo.students.forEach((p,i)=>{p.days[day()]=i===3?'غائب':'حاضر';if(i<5)p.fees[month]=250})
 act(demo,'T',{op:'lesson',g:6,title:'النحو · الجملة الاسمية',text:'تتكون الجملة الاسمية من مبتدأ وخبر. في «العلمُ نورٌ» المبتدأ هو العلم، والخبر هو نور. اكتب ثلاث جمل على النمط نفسه.'})
 act(demo,'T',{op:'slot',g:6,title:'حصة النحو',when:day()+'T17:00',duration:60,place:'القاعة الأولى'});act(demo,'T',{op:'exam',lesson:demo.lessons[0].id,g:6,title:'تدريب على المبتدأ والخبر',minutes:15,q:[{text:'حدّد الخبر في «الشمس مشرقة»',options:['الشمس','مشرقة','السماء','اليوم'],key:1},{text:'اكتب جملة اسمية من إنشائك.',options:[]}]})
 const [one,two]=demo.students
 demo.guardians=[{id:'sample',name:'ولي أمر تجريبي',children:[one.id,two.id]}]
 demo.complaints=[]
 act(demo,'T',{op:'task',g:6,title:'واجب النحو',text:'اكتب ثلاث جمل اسمية وحدد المبتدأ والخبر.',deadline:Date.now()+172800000})
 act(demo,'T',{op:'lesson',g:6,title:'مراجعة أقسام الكلام',review:true,text:'الكلمة اسم أو فعل أو حرف. صنّف الكلمات في جملة ذهب أحمد إلى المدرسة.'})
 act(demo,'T',{op:'exam',g:6,title:'مراجعة أقسام الكلام',minutes:10,q:[{text:'ما نوع الكلمة «في»؟',options:['اسم','فعل','حرف','جملة'],key:2}]})
 const e=demo.exams[0]
 e.closed=true
 ;[one,two].forEach((p,i)=>{p.work[e.id]={start:Date.now()-180000,end:Date.now()-60000,score:1-i,answers:[2-i],feedback:i?'راجع حروف الجر':'أحسنت'}})
 const user=role==='P'?'P:sample':role==='A'?'A':one.id
 return {sandbox:demo,user}
}
