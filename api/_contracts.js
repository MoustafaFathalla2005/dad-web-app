import {check,day} from '../public/core.js'
export const currentMonth=()=>day().slice(0,7)
export const hourly=rate=>({mode:'hour',rate,percent:0})
export function contract(input){
 const mode=input.mode||'hour'
 check(['hour','lesson','salary','percent','mixed'].includes(mode),'اختر طريقة الأجر')
 const parse=x=>{
  check(/^\d{1,7}(\.\d{1,2})?$/.test(String(x)),'أدخل قيمة صحيحة بخانتين عشريتين بحد أقصى')
  return Math.round(Number(x)*100)
 }
 const rate=mode==='percent'?0:parse(input.rate)
 const percent=['mixed','percent'].includes(mode)?parse(input.percent):0
 check(percent<=10000,'النسبة لا تتجاوز ١٠٠٪')
 return {mode,rate,percent}
}
export function planAt(history,month){
 const key=Object.keys(history||{}).filter(x=>x<=month).sort().pop()
 return key?history[key]:null
}
export const lessonPay=(p,minutes)=>p.mode==='hour'?Math.round(p.rate*minutes/60):p.mode==='lesson'?p.rate:0
export const basePay=p=>['salary','mixed'].includes(p?.mode)?p.rate:0
export const commission=(p,amount)=>Math.round((p?.percent||0)*amount/10000)
export function checkMonth(m){
 check(typeof m==='string'&&/^20\d\d-(0[1-9]|1[012])$/.test(m),'اختر شهر السريان')
 check(m>=currentMonth(),'لا يمكن تغيير اتفاق شهر سابق')
}