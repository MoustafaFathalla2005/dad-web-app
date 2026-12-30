// Offline only. Never log or persist plaintext. Caller owns the backup and atomic cutover.
import {cipherKey,protectedValue} from '../api/_vault.js'
export function rekey(snapshot,current,next){
 for(const hex of [current,next])if(typeof hex!=='string'||!/^[a-f0-9]{64}$/i.test(hex))throw Error('invalid key')
 if(current.toLowerCase()===next.toLowerCase())throw Error('unchanged key')
 const copy=structuredClone(snapshot)
 function migrate(row,field,id){
  const clear=protectedValue(current,id,row[field],true)
  const sealed=protectedValue(next,id,clear)
  if(protectedValue(next,id,sealed,true)!==clear)throw Error('verification failed')
  row[field]=sealed
 }
 if(copy.mfa?.secret)migrate(copy.mfa,'secret','admin-mfa')
 for(const route of copy.routes||[])if(route.destination)migrate(route,'destination',cipherKey(route))
 return copy
}
