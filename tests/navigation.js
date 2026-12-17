import test from 'node:test'
import assert from 'node:assert/strict'
import {accountGuide,pageVisible} from '../public/features/help/navigation.js'
import {aboutPage} from '../public/features/help/about.js'
import {allowed} from '../public/core.js'

test('Help links follow the current assistant assignment and teacher grants',()=>{
 const assistant={assistant:true,levels:[0],permissions:['monitor']}
 const can=key=>allowed(assistant,key)
 const listed=()=>accountGuide(assistant,can).pages.map(p=>p.id)
 assert(listed().includes(3))
 assert(!listed().includes(18))
 assistant.permissions=['grade']
 assert(listed().includes(18))
 assert(!accountGuide(assistant,can).pages.find(p=>p.id===3).detail.includes('البث'))
 assistant.permissions=['roll']
 assert(!listed().includes(3))
 assert(!listed().includes(21))
 assistant.levels=[]
 assert.deepEqual(listed(),[])
 const faculty={teacher:true,faculty:true,levels:[1],billing:false}
 assert(!pageVisible(faculty,()=>true,5))
 faculty.billing=true
 assert(pageVisible(faculty,()=>true,5))
 assert(!pageVisible(faculty,()=>true,21))
 assert(!pageVisible({isAdmin:true},()=>true,999))
})
test('Public help exposes no private pages and parents have only their two destinations',()=>{
 const no=()=>false
 assert(!aboutPage({login:true},no,[],null).includes('#page-'))
 assert.deepEqual(accountGuide({guardian:true},no).pages.map(p=>p.id),[0,20])
})