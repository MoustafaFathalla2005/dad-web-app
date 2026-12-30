import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {sessionSigner} from '../api/_sessions.js'
test('New signatures are binding-specific and old sessions have a hard transition deadline',()=>{
 const key=()=>randomBytes(32).toString('hex')
 const env={BAYAN_SECRET:key()},now=Date.now(),until=String(now+28800000),value='F.'+until
 const old=sessionSigner(env,'tab')
 env.BAYAN_SESSION_V2=now+':'+key()
 const next=sessionSigner(env,'tab')
 assert.ok(next.valid('F',until,old.issue(value),now))
 assert.ok(next.valid('F',until,next.issue(value),now))
 assert.ok(!old.valid('F',until,next.issue(value),now))
 assert.ok(!sessionSigner(env,'other').valid('F',until,next.issue(value),now))
 assert.ok(!next.valid('F',until,old.issue(value),Number(until)))
 const later=String(+until+1)
 assert.ok(!next.valid('F',later,old.issue('F.'+later),now))
 assert.ok(next.valid('F',later,next.issue('F.'+later),now))
})
