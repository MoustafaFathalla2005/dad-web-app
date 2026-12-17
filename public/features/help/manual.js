// The password field is created only after a deliberate username entry.
const accepted=new WeakMap()
export function startLogin(box,role,verify){
 const input=box.querySelector('[name=username]')
 const touch=navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches
 let typed=false
 const unlock=()=>{if(!typed)input.value='';input.readOnly=false}
 input.addEventListener('focus',()=>{if(!typed)input.value='';if(touch)unlock()})
 input.addEventListener('keydown',e=>{
  if(e.isTrusted&&(e.key.length===1||['Backspace','Delete','Dead','Process','Unidentified'].includes(e.key)))unlock()
 })
 input.addEventListener('paste',e=>{if(e.isTrusted)unlock()})
 input.addEventListener('input',e=>{
  typed=e.isTrusted&&!!e.inputType&&e.inputType!=='insertReplacementText'
  if(!typed)input.value=''
 })
 input.addEventListener('blur',()=>{input.readOnly=true})
 const form=input.form
 accepted.set(form,()=>{
  const name=input.value.trim()
  if(!typed||!name)return false
  form.autocomplete='on'
  box.innerHTML='<label>اسم المستخدم<input name="username" autocomplete="username" readonly></label><label>كلمة المرور<input type="password" name="code" required autocomplete="current-password" dir="ltr"></label>'+
   (role==='T'?'<label>رمز التحقق إذا فعّلته<input name="otp" autocomplete="one-time-code" dir="ltr" maxlength="24"></label>':'')+
   '<button type="submit" class="primary">تسجيل الدخول</button><button type="button" data-op="changeName">تغيير اسم المستخدم</button><p role="alert" class="error" id="loginError"></p>'
  if(verify)box.insertAdjacentHTML('afterbegin','<div class="trialLabel">أدخل كلمة مرور الأدمن لتأكيد المعاينة</div>')
  form.elements.username.value=name
  accepted.set(form,name)
  form.elements.code.focus()
  return true
 })
}
export function readyToLogin(form){
 const step=accepted.get(form)
 if(typeof step==='function')return step()?'next':'invalid'
 return step&&step===form.elements.username?.value&&form.elements.code?.value?'ready':'invalid'
}