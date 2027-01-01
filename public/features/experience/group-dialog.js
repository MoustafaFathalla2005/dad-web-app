import {partition,eligibleStudents} from './group-plan.js'
import {esc} from '../../shared/html.js'

export function groupDialog({modal,ownerSelect,db,grade,save}){
 modal('توزيع الطلاب على مجموعات جديدة',
 '<section class="groupPlan">'+(db.isAdmin?ownerSelect():'')+
 '<p>نوزّع غير المسجّلين في مجموعات هذا المعلم بالترتيب على مجموعات متقاربة العدد. لا تتغير العضويات السابقة. تبدأ الشهرية بصفر حتى تحددها.</p>'+
 '<label>اسم المجموعات<input maxlength="60" data-prefix placeholder="مثال · مراجعة الصيف"></label>'+
 '<label>أقصى عدد في المجموعة<input type="number" min="1" max="50" value="20" data-cap></label>'+
 '<details><summary data-count></summary><div data-people></div></details>'+
 '<button type="button" data-preview>معاينة التوزيع</button><section data-plan></section>'+
 '<p data-message role="alert"></p><button type="button" class="primary" data-confirm hidden>اعتماد وإنشاء المجموعات</button></section>')
 const box=document.querySelector('.groupPlan')
 const find=q=>box.querySelector(q)
 const owner=()=>find('[name=owner]')?.value||db.groupOwner
 const submit=find('[data-confirm]'),message=find('[data-message]')
 let request
 function reset(){
  request=null;submit.hidden=true;find('[data-plan]').replaceChildren();message.textContent=''
  find('[data-count]').textContent='الطلاب المختارون · '+box.querySelectorAll('[data-people] input:checked').length
 }
 function populate(){
  const people=eligibleStudents(db.students,db.groups||[],grade,owner())
  find('[data-people]').innerHTML=people.map(p=>'<label class="line"><input type="checkbox" checked value="'+esc(p.id)+'">'+esc(p.name)+'</label>').join('')||'لا يوجد طلاب متاحون لهذا المعلم.'
  reset()
 }
 box.oninput=reset
 if(find('[name=owner]'))find('[name=owner]').onchange=populate
 populate()
 find('[data-preview]').onclick=()=>{
  reset()
  try{
   const members=Array.from(box.querySelectorAll('[data-people] input:checked'),x=>x.value)
   const prefix=find('[data-prefix]').value,capacity=find('[data-cap]').valueAsNumber
   const plan=partition(members,capacity,prefix)
   const names=new Map(db.students.map(s=>[s.id,s.name]))
   find('[data-plan]').innerHTML=plan.map(row=>'<article><b>'+esc(row.name)+' · '+row.members.length+'</b><p>'+row.members.map(id=>esc(names.get(id))).join('، ')+'</p></article>').join('')
   request={op:'autoGroups',g:grade,owner:owner(),prefix,capacity,members}
   submit.hidden=false
  }catch(e){message.textContent=e.message}
 }
 submit.onclick=async()=>{
  if(!request||box.inert)return
  box.inert=true
  try{await save(request)}
  catch(e){message.textContent=e.message}
  finally{box.inert=false}
 }
}
