import assert from 'node:assert/strict'
import test from 'node:test'
import {lessonAudio} from '../api/_audio.js'
test('MPEG Layer III framing requires complete frames and bounded input',()=>{
 const frame=Buffer.alloc(144)
 frame.set([255,243,100,196])
 const audio=Buffer.concat([frame,frame])
 assert(lessonAudio(audio.toString('base64')))
 for(const invalid of [frame,audio.subarray(1),audio.subarray(0,220),Buffer.from('not audio'),Buffer.concat([audio,Buffer.from('tail')])])
  assert.equal(lessonAudio(invalid.toString('base64')),false)
 assert.equal(lessonAudio('A'.repeat(4000004)),false)
})
