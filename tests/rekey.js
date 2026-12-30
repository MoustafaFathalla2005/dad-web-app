import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {rekey} from '../scripts/rekey.mjs'
import {protectedValue,cipherKey} from '../api/_vault.js'

test('Vault rehearsal preserves MFA and notification destinations, rolls back and fails closed',()=>{
 const key=()=>randomBytes(32).toString('hex'),old=key(),next=key()
 const route={principal:'p',channel:'telegram',context:'F'}
 const data={mfa:{secret:protectedValue(old,'admin-mfa','test')},routes:[{...route,destination:protectedValue(old,cipherKey(route),'sample')},{pin:'pending'}]}
 const original=structuredClone(data)
 const moved=rekey(data,old,next)
 assert.deepEqual(data,original)
 assert.equal(protectedValue(next,'admin-mfa',moved.mfa.secret,true),'test')
 assert.equal(protectedValue(next,cipherKey(route),moved.routes[0].destination,true),'sample')
 assert.throws(()=>protectedValue(old,'admin-mfa',moved.mfa.secret,true))
 assert.equal(protectedValue(old,'admin-mfa',rekey(moved,next,old).mfa.secret,true),'test')
 assert.throws(()=>rekey(data,key(),next))
 assert.throws(()=>rekey(data,old,old))
 data.routes[0].principal='changed'
 assert.throws(()=>rekey(data,old,next))
 assert.equal(data.mfa.secret,original.mfa.secret)
})
