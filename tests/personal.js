import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {initMenu,localMenu,menuPatch,validIdentity} from '../api/_menu.js'
import {groupsFor} from '../public/features/help/menu.js'
test('Personal menus merge only approved fields, are isolated, and cannot add pages',()=>{
 const sql=new DatabaseSync(':memory:')
 initMenu(sql)
 const save=(who,p)=>localMenu(sql,who,menuPatch(p))
 save('A:one',{compact:true,opened:[3]})
 const account=save('A:one',{favorites:[3,3,2],pages:[5,21],recent:[1,2,3,4,5,7]})
 assert.deepEqual(account.favorites,[3,2])
 assert.equal(account.compact,true)
 assert.equal(account.recent.length,5)
 assert.deepEqual(save('A:two'),{})
 for(const p of [{account:'T'},{identity:{}},{favorites:[6]},{order:[100]},{compact:'on'}])assert.throws(()=>save('A:one',p))
 const pages=groupsFor({assistant:true,levels:[0]},()=>false,account).flatMap(x=>x[2])
 assert(!pages.includes(5)&&!pages.includes(21))
 sql.close()
})
test('Branding uses known palettes and accepts only bounded raster logos',()=>{
 assert(validIdentity({scheme:'blue',logo:''}))
 assert(!validIdentity({scheme:'red',logo:''}))
 assert(!validIdentity({scheme:'jade',logo:'data:image/svg+xml;base64,dGVzdA=='}))
 assert(!validIdentity({scheme:'plum',logo:'data:image/png;base64,'+'a'.repeat(41000)}))
})