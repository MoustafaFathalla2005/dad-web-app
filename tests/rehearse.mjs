import {rehearse} from '../scripts/rehearse.mjs'
import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
const files=['public/dad.svg','public/apple-touch-icon.png'].map(file=>({id:randomUUID(),data:readFileSync(file).toString('base64')}))
const body=JSON.stringify({students:[{id:'s',days:{date:'حاضر'},work:{exam:{draft:['إجابة']}},fees:{month:90},submissions:{task:{file:files[0].id}}}],events:[],lessons:[{id:'a',audio:files[1].id,pdf:files[0].id}],exams:[]})
const requests=JSON.stringify([{id:'lead',owner:'F',grade:0,created:1,state:'new',source:'test',details:{name:'تجربة'}}])
await rehearse({v:12,files,fileCount:files.length,requests,menus:'{"F":{"compact":true}}',body})

import assert from 'node:assert/strict'
await assert.rejects(rehearse({v:12,files:files.slice(0,1),fileCount:1,requests,menus:'{}',body}),/attachment references/)
console.log('Missing lesson audio detected')
