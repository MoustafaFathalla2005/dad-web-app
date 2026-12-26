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

import {encode} from '../public/features/study/phones.js'
test('Arabic short and long vowels, stress, and duration control',()=>{
 const brief=encode('بَ.'),long=encode('بَا.')
 assert.deepEqual(brief.tokens,[1,12,41,6,2])
 assert.deepEqual(long.tokens,[1,12,44,6,2])
 assert.deepEqual(brief.stress,[0,0,1,0,0])
 assert.equal(brief.duration[2],12)
 assert.equal(long.duration[2],24)
 assert.throws(()=>encode('كِتَابٌ '.repeat(110)))
})
