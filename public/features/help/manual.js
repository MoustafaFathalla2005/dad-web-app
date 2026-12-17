// Keep the native password control and allow typing, IME and explicit paste.
// Autofill hints are best effort; a browser can choose to ignore them.
const edited=new WeakSet()
function filled(field){
 try{return field.matches(':autofill')}catch{return false}
}
export function manualLogin(box){
 const touch=navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches
 for(const field of box.querySelectorAll('input')){
  field.value=''
  const reset=()=>{
   edited.delete(field)
   field.value=''
   field.readOnly=!touch
  }
  const unlock=()=>{
   if(!edited.has(field))field.value=''
   field.readOnly=false
  }
  field.addEventListener('focus',()=>{
   if(filled(field)||!edited.has(field))reset()
   if(touch)unlock()
  })
  field.addEventListener('keydown',e=>{
   if(e.isTrusted&&(e.key.length===1||['Backspace','Delete','Dead','Process','Unidentified'].includes(e.key)))unlock()
  })
  field.addEventListener('paste',e=>{if(e.isTrusted)unlock()})
  field.addEventListener('blur',()=>{field.readOnly=true})
  field.addEventListener('input',e=>{
   if(!e.isTrusted||filled(field)||!e.inputType||e.inputType==='insertReplacementText')reset()
   else edited.add(field)
  })
 }
}
export function hasManualLogin(form){
 return ['username','code'].every(name=>{
  const field=form.elements.namedItem(name)
  return field&&field.value&&edited.has(field)&&!filled(field)
 })
}