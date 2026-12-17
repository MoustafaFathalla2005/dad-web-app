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
  form.autocomplete='off'
  box.innerHTML='<label>اسم المستخدم<input name="username" autocomplete="username" readonly></label><div class="passwordField"><label for="loginPass">كلمة المرور</label><div class="passLine"><input id="loginPass" type="password" name="code" required readonly autocomplete="off" dir="ltr"><button type="button" id="showPass" aria-label="إظهار كلمة المرور" aria-pressed="false" hidden><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M3 3L21 21"/></svg></button></div><button type="button" id="savedLogin">استخدام كلمة مرور محفوظة</button></div>'+
   (role==='T'?'<label>رمز التحقق إذا فعّلته<input name="otp" autocomplete="one-time-code" dir="ltr" maxlength="24"></label>':'')+
   '<button type="submit" class="primary">تسجيل الدخول</button><button type="button" data-op="changeName">تغيير اسم المستخدم</button><p role="alert" class="error" id="loginError"></p>'
  if(verify)box.insertAdjacentHTML('afterbegin','<div class="trialLabel">أدخل كلمة مرور الأدمن لتأكيد المعاينة</div>')
  form.elements.username.value=name
  const code=form.elements.code, saved=box.querySelector('#savedLogin')
  const eye=box.querySelector('#showPass')
  function reveal(on){
   code.type=on?'text':'password'
   eye.setAttribute('aria-pressed',String(on))
   eye.setAttribute('aria-label',on?'إخفاء كلمة المرور':'إظهار كلمة المرور')
  }
  eye.onclick=()=>{
   const pos=code.selectionEnd
   reveal(code.type==='password')
   code.focus()
   code.setSelectionRange(pos,pos)
  }
  box.querySelector('.passLine').addEventListener('focusout',e=>{
   if(!e.currentTarget.contains(e.relatedTarget))reveal(false)
  })
  let manager=false,manual=''
  const enable=()=>{code.readOnly=false}
  code.addEventListener('keydown',e=>{
   if(e.isTrusted&&(e.key.length===1||['Dead','Process','Unidentified'].includes(e.key)))enable()
  })
  code.addEventListener('paste',e=>{if(e.isTrusted)enable()})
  if(touch)code.addEventListener('pointerdown',enable)
  code.addEventListener('input',e=>{
   if(manager)return
   if(!e.isTrusted||!e.inputType||e.inputType==='insertReplacementText'||code.matches(':autofill')){
    code.value=manual
    return
   }
   manual=code.value
   saved.hidden=!!manual
   eye.hidden=!manual
   if(!manual)reveal(false)
  })
  saved.onclick=()=>{
   manager=true
   saved.hidden=true
   form.autocomplete='on'
   code.autocomplete='current-password'
   enable()
   code.focus()
  }
  accepted.set(form,()=>{
   reveal(false)
   if(form.elements.username.value!==name||!code.value||(!manager&&code.value!==manual))return 'invalid'
   form.autocomplete='on'
   code.autocomplete='current-password'
   return 'ready'
  })
  if(!touch)code.focus()
  return true
 })
}
export function readyToLogin(form){
 const step=accepted.get(form)
 if(typeof step==='function')return form.elements.code?step():step()?'next':'invalid'
 return 'invalid'
}