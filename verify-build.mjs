import {readdirSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
for(const root of ['api','public']){
 for(const file of readdirSync(root,{recursive:true}).filter(x=>x.endsWith('.js'))){
  execFileSync(process.execPath,['--check',root+'/'+file])
 }
}
for(const file of readFileSync('public/sw.js','utf8').split('self.addEventListener')[0].matchAll(/'\/([^']+)'/g)){
 assert(readFileSync('public/'+file[1]).length>0,file[1])
}
const {desk}=await import('./api/_desk.js')
const {channelStats}=await import('./public/features/admissions/analytics.js')
const {drafts,passages}=await import('./public/features/study/tutor.js')
const {linkChannel}=await import('./api/_channels.js')
assert.throws(()=>desk({},'student',{action:'list'}))
assert.throws(()=>linkChannel({},{channel:'telegram',action:'pair'},'P:demo','F',0))
assert.equal(channelStats([{state:'confirmed'}])[0].ratio,100)
assert.equal(drafts(passages([{page:2,text:'العلم نور يضيء طريق المستقبل.'}]))[0].page,2)
console.log('Browser and API syntax and offline assets verified')
