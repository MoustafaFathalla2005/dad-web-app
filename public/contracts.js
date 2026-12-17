import {esc} from './shared/html.js'
export const modes={hour:'بالساعة',lesson:'بالحصة',salary:'راتب شهري',percent:'نسبة من المحصّل',mixed:'راتب شهري ونسبة'}
export function describe(p){
 if(!p)return 'لم يُحدد الأجر'
 return modes[p.mode]+(p.mode==='percent'?'':' · '+p.rate/100+' ج.م')+(p.percent?' · '+p.percent/100+'٪':'')
}
export function fields(p,month){
 const mode=p?.mode||'hour'
 return '<div class="contractFields">'+(month?'<label>يبدأ من شهر<input type="month" required name="effective" value="'+esc(month)+'" min="'+esc(month)+'"></label>':'')+
 '<label>نظام الأجر<select name="mode">'+Object.entries(modes).map(([id,title])=>'<option value="'+id+'" '+(id===mode?'selected':'')+'>'+title+'</option>').join('')+'</select></label>'+
 '<label class="fixedPay"><span></span><input type="number" name="rate" required min="0" step="0.01" value="'+(p?p.rate/100:'')+'"></label>'+
 '<label class="variablePay">النسبة من المحصّل %<input type="number" name="percent" required min="0" max="100" step="0.01" value="'+(p?.percent?p.percent/100:'')+'"></label></div>'
}
export function wireContracts(root){
 for(const box of root.querySelectorAll('.contractFields')){
  const mode=box.querySelector('select')
  const toggle=(selector,hidden)=>{
   const label=box.querySelector(selector)
   label.hidden=label.querySelector('input').disabled=hidden
  }
  const sync=()=>{
   toggle('.fixedPay',mode.value==='percent')
   toggle('.variablePay',!['percent','mixed'].includes(mode.value))
   box.querySelector('.fixedPay span').textContent=mode.value==='hour'?'سعر الساعة بالجنيه':mode.value==='lesson'?'سعر الحصة بالجنيه':'الراتب الشهري بالجنيه'
  }
  mode.onchange=()=>{
   for(const field of box.querySelectorAll('input[type=number]'))field.value=''
   sync()
  }
  sync()
 }
}