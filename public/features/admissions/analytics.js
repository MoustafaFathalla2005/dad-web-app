const channels={friend:'ترشيح شخصي',facebook:'فيسبوك',whatsapp:'واتساب',search:'بحث',other:'أخرى',unknown:'غير محدد'}
export function channelStats(requests){
 return Object.entries(channels).flatMap(([id,label])=>{
  const rows=requests.filter(x=>(Object.hasOwn(channels,x.channel)?x.channel:'unknown')===id)
  if(!rows.length)return []
  const confirmed=rows.filter(x=>x.state==='confirmed').length
  return [{label,total:rows.length,confirmed,ratio:Math.round(100*confirmed/rows.length)}]
 })
}
