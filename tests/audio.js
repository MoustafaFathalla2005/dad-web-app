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

import {readClip,packAudio} from '../api/_audio.js'
import {compareWords} from '../public/features/study/reading.js'
test('Question audio and general exam audio keep their original index',()=>{
 const frame=Buffer.alloc(144)
 frame.set([255,243,100,196])
 const clip=n=>Buffer.concat(Array(n).fill(frame)).toString('base64')
 const body={audioData:clip(2),q:[{},{}],clips:[null,clip(3)]}
 const {data,slices}=packAudio(body)
 assert.equal(readClip(data,slices),clip(2))
 assert.equal(readClip(data,slices,1),clip(3))
 for(const i of [0,-1,'1',null,2,1.5])assert.equal(readClip(data,slices,i),null)
 assert.equal(packAudio({...body,clips:[null,'bad']}),null)
 assert.equal(packAudio({...body,clips:[clip(2)]}),null)
 assert.equal(packAudio({...body,clips:[clip(12500),clip(12500)]}),null)
})
test('Reading flags a missing word without shifting later words',()=>{
 assert.deepEqual(compareWords('قَرَأَ سامي كتابًا جديدًا','قرأ كتابا جديدا'),[1])
 assert.deepEqual(compareWords('قرأ سامي','قرأ اليوم سامي'),[])
})
