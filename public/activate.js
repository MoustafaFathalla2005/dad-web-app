const ticket=location.hash.slice(1)
history.replaceState(null,'',location.pathname)
const form=document.querySelector('form'),status=document.querySelector('[role=status]')
form.onsubmit=async event=>{
 event.preventDefault()
 const [first,second,button]=form.elements
 if(first.value.trim()!==second.value.trim()){status.textContent='الكلمتان غير متطابقتين';return}
 button.disabled=true
 try{
  const result=await fetch('/api/school',{method:'POST',headers:{'Content-Type':'application/json','x-bayan':'1'},body:JSON.stringify({op:'activateStudent',ticket,password:first.value})})
  const data=await result.json()
  if(!result.ok||!data.username){status.textContent=data.error||'تعذر التفعيل';return}
  form.reset()
  form.hidden=true
  status.textContent='تم التفعيل. اسم المستخدم هو '+data.username
 }catch{status.textContent='تعذر تأكيد التفعيل. جرّب تسجيل الدخول أولًا.'}
 finally{button.disabled=false}
}
