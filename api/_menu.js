export function initMenu(sql){
 sql.exec('CREATE TABLE IF NOT EXISTS menu_preferences(account TEXT PRIMARY KEY, settings TEXT NOT NULL)')
}
export function menuPatch(p){
 if(p===undefined)return null
 if(!p||typeof p!=='object'||Array.isArray(p))throw Error('invalid')
 const out={}
 for(const [key,value] of Object.entries(p)){
  if(key==='compact'&&typeof value==='boolean')out.compact=value
  else if(['favorites','recent','order','opened','pages'].includes(key)&&Array.isArray(value)&&value.length<=23&&value.every(i=>Number.isInteger(i)&&i>=0&&i<=22&&i!==6)){
   out[key]=[...new Set(value)].slice(0,key==='recent'?5:23)
  }else throw Error('invalid')
 }
 return out
}
export function localMenu(sql,id,patch){
 if(patch)sql.prepare('insert into menu_preferences values(?,?) on conflict(account) do update set settings=json_patch(settings,excluded.settings)').run(id,JSON.stringify(patch))
 return JSON.parse(sql.prepare('select settings from menu_preferences where account=?').get(id)?.settings||'{}')
}
export function validIdentity(v){
 if(!v||!['jade','blue','plum','umber'].includes(v.scheme)||typeof v.logo!=='string')return false
 if(!v.logo)return true
 if(v.logo.length>40000||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(v.logo))return false
 const data=Buffer.from(v.logo.slice(22),'base64')
 return data.length>=60&&data.subarray(0,16).toString('hex')==='89504e470d0a1a0a0000000d49484452'&&data.readUInt32BE(16)===96&&data.readUInt32BE(20)===96&&data.subarray(-8).toString('hex')==='49454e44ae426082'
}