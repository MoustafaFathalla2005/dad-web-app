import {esc} from './shared/html.js'
import {day} from './core.js'
export async function openDesk({db,call,modal,btn,child}){
 const parent=db.guardian,manager=db.teacher
 const request=b=>call({op:'desk',...b})
 const title=parent?'مواعيد المعلم':'مهام الفريق والموافقات'
 const initial=await request({action:'list'})
 if(!initial.rows)throw Error('انتهت الجلسة')
 modal(title,'<section id="deskPanel"></section>')
 const root=document.querySelector('#deskPanel')
 let busy=false
 function draw(data){
  const targets=data.targets.filter(t=>!parent||t.child===child)
  const rows=data.rows.filter(x=>!parent||x.child===child)
  const form=targets.length?'<form><label>الطرف الآخر<select name="target">'+targets.map((t,i)=>'<option value="'+i+'">'+esc(t.label)+'</option>').join('')+'</select></label><label>التاريخ<input type="date" name="date" required min="'+day()+'" value="'+day()+'"></label>'+
   (parent?'<label>وقت الموعد بتوقيت القاهرة<input type="time" required name="time"></label>':'')+
   '<label>التفاصيل<textarea required minlength="3" maxlength="240" name="text"></textarea></label><button class="primary">'+(manager?'إسناد مهمة':parent?'طلب موعد':'طلب موافقة')+'</button></form>':'<p>لا توجد تكليفات متاحة حاليًا.</p>'
  root.innerHTML=form+'<p role="status"></p><h3>السجل · '+rows.length+'</h3>'+rows.map(x=>{
   const actions=x.state!=='انتظار'?'':x.kind==='مهمة'?'<button data-step="done">تم الإنجاز</button>':manager?'<button data-step="approve">موافقة</button><button data-step="reject">رفض</button>':''
   return '<article class="ticket" data-record="'+esc(x.id)+'"><strong>'+x.kind+' · '+x.state+'</strong><p>'+esc([x.teacher,x.label,x.date,x.time].filter(Boolean).join(' · '))+'</p><p>'+esc(x.text)+'</p>'+actions+'</article>'
  }).join('')
  root.onsubmit=e=>{
   e.preventDefault();e.stopPropagation()
   const {target,...fields}=Object.fromEntries(new FormData(e.target))
   const {lead,member,child}=targets[target]
   run({action:'create',lead,member,child,...fields})
  }
 }
 async function run(b){
  if(busy)return
  busy=true
  try{const result=await request(b);draw(result);root.querySelector('[role=status]').textContent='تم الحفظ'}
  catch(e){root.querySelector('[role=status]').textContent=e.message}
  finally{busy=false}
 }
 root.onclick=e=>{
  if(e.target.dataset.step)run({action:e.target.dataset.step,id:e.target.closest('article').dataset.record})
 }
 draw(initial)
}
