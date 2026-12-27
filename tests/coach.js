import {lessonCoach} from '../public/features/study/coach.js'
import {pairs} from '../public/features/study/reading.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
const rows=[{text:'الفاعل اسم مرفوع يدل على من قام بالفعل',page:2,title:''},{text:'مصدر الطاقة هو الشمس',page:3,title:''}]
test('Voice coach stays in lesson, gives examples, handles retry and resets',()=>{
 const chat=lessonCoach(rows)
 assert.match(chat('start').text,/قام بالفعل/)
 assert.equal(chat('ask','الفاعل').page,2)
 assert.match(chat('example').text,/مَرْيَم/)
 assert.match(chat('quiz').text,/من رسم/)
 assert.match(chat('ask','وردة').text,/حاول/)
 assert.match(chat('ask','مَرْيَمُ').text,/أحسنت/)
 assert.equal(chat('next').page,3)
 assert.match(chat('quiz').text,/فراغ/)
 chat('reset')
 assert.match(chat('ask','المحيطات').text,/لم أجد/)
 assert.equal(chat('ask','مصدر الطاقة').page,3)
 assert.equal(lessonCoach([])('start').page,undefined)
})
test('Contrast exercises give examples for both target letters',()=>{
 for(const [a,b,x,y,hint] of pairs){assert(x.startsWith(a)&&y.startsWith(b)&&hint.length>15)}
})
