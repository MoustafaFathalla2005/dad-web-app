import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto'

export const cipherKey=x=>'destination:'+x.channel+':'+x.principal+':'+x.context
export function protectedValue(hex,id,value,decode=false){
 if(typeof hex!=='string'||!/^[0-9a-f]{64}$/i.test(hex))throw Error('vault')
 const key=Buffer.from(hex,'hex')
 if(key.length!==32)throw Error('vault')
 if(!decode){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
 cipher.setAAD(Buffer.from(id))
 return Buffer.concat([iv,cipher.update(value,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64')
 }
 const bytes=Buffer.from(value,'base64'),cipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12))
 cipher.setAAD(Buffer.from(id));cipher.setAuthTag(bytes.subarray(-16))
 return Buffer.concat([cipher.update(bytes.subarray(12,-16)),cipher.final()]).toString('utf8')
}
