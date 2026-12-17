// Only keep a tab binding and route, never the session cookie, credentials or page contents.
const key='bayan.reload.v1'
export function forgetRoute(){
 try{sessionStorage.removeItem(key)}catch{}
}
export function rememberRoute(route){
 try{sessionStorage.setItem(key,JSON.stringify(route))}catch{}
}
export function readRoute(){
 try{
  const raw=sessionStorage.getItem(key)
  forgetRoute()
  if(!raw||performance.getEntriesByType('navigation')[0]?.type!=='reload')return
  const r=JSON.parse(raw)
  if(/^[a-f0-9]{64}$/.test(r.binding)&&Number.isInteger(r.page)&&Number.isInteger(r.g))return r
 }catch{}
}