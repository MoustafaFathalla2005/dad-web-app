const channels={friend:'ترشيح شخصي',facebook:'فيسبوك',whatsapp:'واتساب',search:'بحث',other:'أخرى',unknown:'غير محدد'}
export function channelStats(requests){
 return Object.entries(channels).flatMap(([id,label])=>{
  const rows=requests.filter(x=>(Object.hasOwn(channels,x.channel)?x.channel:'unknown')===id)
  if(!rows.length)return []
  const confirmed=rows.filter(x=>x.state==='confirmed').length
  const linked=rows.filter(x=>x.progress?.name)
  const paid=linked.filter(x=>x.progress.first)
  return [{label,linked:linked.length,paid:paid.length,repeat:paid.filter(x=>x.progress.months>1).length,total:rows.length,confirmed,ratio:Math.round(100*confirmed/rows.length)}]
 })
}
