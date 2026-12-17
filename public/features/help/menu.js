import {names,pageVisible} from './navigation.js'

export const sections=[
 ['الدراسة',4,[4,7,12,19]],
 ['الامتحانات والنتائج',3,[3,18,17,10]],
 ['الفصول والمواعيد',8,[11,1,8,2]],
 ['التواصل والحسابات',20,[22,20,16,5]],
 ['فريق التدريس',14,[14,9,15]],
 ['إعدادات الإدارة',13,[13,21]]
]
const paths=[
'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
'M3 21v-2a6 6 0 0 1 12 0v2M9 3a4 4 0 1 0 .01 0M17 5q6 4 0 7m0 3q4 1 4 6',
'M4 5h16v16H4ZM8 3v4m8-4v4M4 10h16M9 15l2 2 4-4',
'M6 4H4v17h16V4h-3M8 2h8v5H8ZM8 12h8m-8 4h5',
'M2 4q5-2 10 2 5-4 10-2v15q-5-2-10 2-5-4-10-2ZM12 6v15',
'M3 6h18v14H3ZM3 6l14-3v3m4 5h-6v4h6',
'M10 4H3v16h7M9 12h13l-5-5m5 5-5 5',
'M4 10a8 8 0 1 1 1 7M4 4v6h6m2-3v5l4 2',
'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',
'M4 14v-3a8 8 0 0 1 16 0v6q0 4-8 4M4 11h3v6H4Zm16 0h-3v6h3',
'M12 3a4 4 0 1 0 .01 0M4 21a8 8 0 0 1 16 0',
'M2 8 12 3l10 5-10 5ZM6 11v6q6 5 12 0v-6m4-3v8',
'M14 3H4v18h16V9Zm0 0v6h6M8 15l3 3 5-6',
'M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM9 12l2 2 4-5',
'M9 4h12v13h-7M3 21v-4q3-4 7 0v4M6 6a3 3 0 1 0 .01 0m4 9 6-6',
'M3 21a6 6 0 0 1 12 0M9 4a4 4 0 1 0 .01 0m10 4v6m-3-3h6',
'M2 21a6 6 0 0 1 12 0M8 3a4 4 0 1 0 .01 0M18 9a2 2 0 1 0 .01 0m-3 12a3 3 0 0 1 6 0',
'M3 3v18h18M8 17v-5m5 5V7m5 10V4',
'M4 6q8-6 16 0v12q-8 6-16 0ZM4 6q8 6 16 0M4 12q8 6 16 0',
'M3 4h4v16H3Zm7 0h3v16h-3Zm6 2 3-1 3 14-3 1Z',
'M3 4h18v13H9l-6 4ZM8 9h8m-8 4h5',
'M2 12h5l3-8 4 16 3-8h5',
'M3 5h18v14H3ZM3 5l9 8 9-8',
'M3 5h18M3 12h18M3 19h18',
'M10 3a7 7 0 1 0 .01 0M15 15l6 6',
'M3 4h18v16H3ZM15 4v16M8 9l3 3-3 3'
]
const icon=i=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>'
export function ordered(items,order=[],key=x=>x){
 const rank=x=>order.includes(key(x))?order.indexOf(key(x)):100
 return [...items].sort((a,b)=>rank(a)-rank(b))
}
export function groupsFor(db,can,prefs={}){
 return ordered(sections,prefs.order,x=>x[1]).map(([title,k,ids])=>[title,k,ordered(ids.filter(i=>pageVisible(db,can,i)),prefs.pages)]).filter(x=>x[2].length)
}
const normalize=s=>s.trim().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه')
export function sidebar(db,can,page,brand,prefs={}){
 const groups=groupsFor(db,can,prefs)
 const opened=prefs.opened||[]
 const link=i=>`<button type="button" data-op="nav" aria-label="${names[i]}" data-id="${i}" ${page===i?'class="active" aria-current="page"':''}>${icon(i)}<span class="linkName">${names[i]}</span>${i===22?'<span id="requestCount" hidden></span>':''}</button>`
 return `<aside class="rail"><div class="railTop">${brand}<button class="shrink" type="button" aria-controls="routes">${icon(25)}</button><button class="menuSwitch" type="button" aria-expanded="false" aria-controls="routes">${icon(23)} الصفحات<span class="queueBadge" hidden></span></button></div>
 <nav id="routes" aria-label="صفحات الحساب">
 <label class="routeSearch">${icon(24)}<input type="search" placeholder="ابحث عن صفحة" aria-label="ابحث عن صفحة"></label>
 <button type="button" data-op="quickMenu" aria-label="المفضلة وآخر الزيارات" class="quickMenu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 2l3 6.5L22 10l-5 5 1 7-6-3.5L6 22l1-7-5-5 7-1.5Z"/></svg><span class="linkName">المفضلة</span><kbd>Ctrl K</kbd></button>
 ${link(0)}<div class="sectionHead">الأقسام<button type="button" class="openAll">فتح الكل</button></div>
 ${groups.map(([title,k,ids])=>`<details data-section="${k}" ${opened.includes(k)||ids.includes(page)?'open':''}><summary aria-label="${title}">${icon(k)}<span class="groupName">${title}</span>${ids.includes(22)?'<span class="queueBadge" hidden></span>':''}<span class="turn"></span></summary><div><strong class="flyTitle">${title}</strong>${ids.map(link).join('')}</div></details>`).join('')}
 <p role="status" hidden>لا توجد صفحة بهذا الاسم</p></nav>
 <button type="button" class="exit" aria-label="خروج" data-op="logout">${icon(6)}<span>خروج</span></button></aside>`
}
export function wireMenu(prefs={},commit=()=>{}){
 const rail=document.querySelector('.rail')
 if(!rail)return
 const toggle=rail.querySelector('.menuSwitch'),all=rail.querySelector('.openAll'),box=rail.querySelector('input')
 const sections=[...rail.querySelectorAll('details')]
 const links=[...rail.querySelectorAll('[data-op=nav],[data-op=programs]')]
 const shrink=rail.querySelector('.shrink')
 const narrow=()=>rail.classList.contains('compact')&&matchMedia('(min-width:1051px)').matches

 const summaries=sections.map(d=>d.querySelector('summary'))
 const flyClose=()=>sections.forEach(closePanel)
 const compact=on=>{
  flyClose()
  rail.classList.toggle('compact',on)
  const text=on?'توسيع الشريط':'طي الشريط'
  shrink.setAttribute('aria-label',text)
  shrink.setAttribute('aria-expanded',String(!on))
  shrink.title=text
 }
 compact(!!prefs.compact)
 shrink.onclick=()=>{
  if(box.value){box.value='';box.oninput()}
  const next=!narrow()
  compact(next)
  commit({compact:next})
 }
 const tip=document.createElement('span')
 tip.className='railTip'
 tip.setAttribute('aria-hidden','true')
 rail.append(tip)
 const hide=()=>tip.hidden=true
 hide()
 for(const item of [...summaries,links[0],rail.querySelector('.quickMenu'),rail.querySelector('.exit')]){
  const show=()=>{
   if(!narrow()||item.closest('[data-fly]'))return
   tip.textContent=item.getAttribute('aria-label')
   tip.hidden=false
   tip.style.top=Math.min(innerHeight-48,Math.max(6,item.getBoundingClientRect().top+4))+'px'
  }
  item.addEventListener('mouseenter',show)
  item.addEventListener('focus',show)
  item.addEventListener('mouseleave',hide)
  item.addEventListener('blur',hide)
 }
 rail.addEventListener('scroll',()=>{hide();flyClose()})
 const state=()=>{all.textContent=sections.every(d=>d.open)?'طي الكل':'فتح الكل'}
 state()
 const expand=open=>toggle.setAttribute('aria-expanded',String(open))
 toggle.onclick=()=>expand(toggle.getAttribute('aria-expanded')!=='true')
 rail.onkeydown=e=>{
  if(e.key==='Escape'&&narrow()){
   const current=rail.querySelector('[data-fly] summary')
   current?.focus();flyClose();hide();return
  }
  if(e.key==='Escape'&&!box.value){expand(false);toggle.focus()}
  if(e.key==='Enter'&&e.target===box){e.preventDefault();links.find(x=>!x.hidden)?.click()}
 }
 const save=()=>{
  state()
  if(box.value)return
  commit({opened:sections.filter(d=>d.open).map(d=>+d.dataset.section)})
 }
 sections.forEach((d,i)=>summaries[i].addEventListener('click',e=>{
  if(!narrow()){setTimeout(()=>{if(rail.isConnected)save()},0);return}
  e.preventDefault()
  hide()
  const shown=d.hasAttribute('data-fly')
  flyClose()
  if(shown)return
  d.dataset.fly=String(d.open)
  d.open=true
  const panel=d.querySelector('div')
  panel.style.top=Math.max(8,Math.min(d.getBoundingClientRect().top,innerHeight-panel.offsetHeight-12))+'px'
 }))
 all.onclick=()=>{
  const open=!sections.every(d=>d.open)
  sections.forEach(d=>d.open=open)
  save()
 }
 let before
 box.oninput=()=>{
  const query=normalize(box.value)
  if(!before)before=sections.map(d=>d.open)
  links.forEach(b=>b.hidden=!normalize(b.dataset.op==='programs'?'التدريبات والحصص الخاصة الدورات تدريب':names[+b.dataset.id]).includes(query)&&!normalize(b.closest('details')?.querySelector('summary').textContent||'').includes(query))
  sections.forEach((d,i)=>{
   d.hidden=!d.querySelector('button:not([hidden])')
   d.open=query?!d.hidden:before[i]
  })
  if(!query)before=null
  rail.querySelector('.quickMenu').hidden=!!query
  all.hidden=!!query
  rail.querySelector('[role=status]').hidden=links.some(b=>!b.hidden)
  state()
 }
 if(!narrow()&&!toggle.offsetWidth)rail.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})
}
function closePanel(d){
 if(!d.hasAttribute('data-fly'))return
 d.open=d.dataset.fly==='true'
 d.removeAttribute('data-fly')
}
if(typeof document!=='undefined'){
 const closeOutside=e=>{
  for(const d of document.querySelectorAll('.rail [data-fly]'))if(!d.contains(e.target))closePanel(d)
 }
 window.addEventListener('resize',()=>{
  document.querySelectorAll('.rail [data-fly]').forEach(closePanel)
  const tip=document.querySelector('.railTip')
  if(tip)tip.hidden=true
 })
 document.addEventListener('pointerdown',closeOutside)
 document.addEventListener('focusin',closeOutside)
}
