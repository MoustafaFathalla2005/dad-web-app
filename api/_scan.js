import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {inflateRawSync,crc32} from 'node:zlib'

// Application-specific rules. No sample, signature or file hash leaves this process.
const source=String.raw`
rule Bayan_scan_canary {
 strings:
  $a = "BAYAN-SCANNER-SELF-TEST-1B82C644"
  $b = "EICAR-STANDARD-ANTIVIRUS-TEST-FILE!"
 condition: any of them
}
rule Scripted_attachment {
 strings:
  $a = "WScript.Shell" ascii wide nocase
  $b = "Shell.Application" ascii wide nocase
  $c = "PowerShell" ascii wide nocase
  $d = "FromBase64String" ascii wide nocase
  $e = "Invoke-Expression" ascii wide nocase
  $f = "CreateObject(" ascii wide nocase
 condition: (($a or $b) and $f) or ($c and ($d or $e))
}
rule Active_office_payload {
 strings:
  $a="application/vnd.ms-office.vbaProject" ascii wide nocase
  $b="application/vnd.ms-office.activeX" ascii wide nocase
  $c="application/vnd.ms-excel.macrosheet" ascii wide nocase
  $d="application/vnd.ms-office.oleObject" ascii wide nocase
  $e="DDEAUTO " ascii wide nocase
 condition: any of them
}
rule Embedded_windows_program {
 strings:
  $a="This program cannot be run in DOS mode"
  $b={50 45 00 00 (4C 01 | 64 86 | 64 AA)}
 condition: all of them
}`
let pending
const blocked='تعذّر قبول المرفق. اختر ملفًا خاليًا من البرامج المضمنة والمحتوى النشط.'
export const unavailable='فحص الملفات غير متاح مؤقتًا. لم يتم نشر الملف. حاول لاحقًا.'
function matches(scanner,bytes){
 const result=scanner.scan(bytes)
 if(result?.valid!==true||!Array.isArray(result.matches))throw Error(unavailable)
 return result.matches.length>0
}
async function start(){
 const {initSync,Compiler}=await import('@virustotal/yara-x')
 initSync({module:readFileSync(join(process.cwd(),'node_modules/@virustotal/yara-x/pkg/yara_x_js_bg.wasm'))})
 const compiler=new Compiler()
 compiler.addSource(source)
 const rules=compiler.build(),scanner=rules.scanner()
 scanner.setTimeoutMs(3500)
 if(matches(scanner,Buffer.from('Bayan'))||!matches(scanner,Buffer.from('BAYAN-SCANNER-SELF-TEST-1B82C644')))throw Error(unavailable)
 return scanner
}
export async function inspectUpload(bytes){
 let flagged
 try{
  pending??=start()
  flagged=matches(await pending,bytes)
 }catch{pending=undefined;throw Error(unavailable)}
 if(flagged)throw Error(blocked)
}
export async function inspectOfficeEntry(raw,offset,start,end){
 const method=raw.readUInt16LE(offset+10)
 const size=raw.readUInt32LE(offset+24),packed=raw.readUInt32LE(offset+20)
 const pos=start+30+raw.readUInt16LE(start+26)+raw.readUInt16LE(start+28)
 const fail=()=>{throw Error(blocked)}
 if(![0,8].includes(method)||raw.readUInt16LE(start+8)!==method||pos+packed>end||size>32000000)fail()
 const src=raw.subarray(pos,pos+packed)
 let bytes
 try{bytes=method===8?inflateRawSync(src,{maxOutputLength:Math.max(1,size)}):src}catch{fail()}
 if(bytes.length!==size||crc32(bytes)!==raw.readUInt32LE(offset+16))fail()
 if(bytes.length)await inspectUpload(bytes)
}
