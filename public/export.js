import {zipSync,strToU8} from './fflate.js'
const xml=s=>String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function workbook(d){
 const titles=['المدرس','القسم','المادة أو التدريب','الدقائق','المحصّل','مصروفات','مكافآت','خصومات','الأجر','السلف ضمن المدفوع','المدفوع','المتبقي','الصافي']
 const rows=[['بيان',d.month,'المبالغ بالجنيه المصري',d.closed?'مقفل':'مفتوح'],titles,...d.rows.map(t=>[t.name,t.unit,t.subject,t.minutes,...['income','cost','bonus','deduction','wages','advance','paid','left','net'].map(k=>(t[k]||0)/100)]),['الإجمالي مع غير الموزع','','','',d.income/100,d.cost/100,'','',d.wages/100,'',d.paid/100,d.left/100,d.net/100]]
 const ns='http://schemas.openxmlformats.org/',main=ns+'spreadsheetml/2006/main',rel=ns+'officeDocument/2006/relationships'
 const files={}
 const put=(k,s)=>files[k]=strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s)
 const links=(k,type,target)=>put(k,'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+target+'"/></Relationships>')
 put('[Content_Types].xml','<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')
 links('_rels/.rels','officeDocument','xl/workbook.xml')
 links('xl/_rels/workbook.xml.rels','worksheet','worksheets/sheet1.xml')
 put('xl/workbook.xml','<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets><sheet name="الحسابات" sheetId="1" r:id="rId1"/></sheets></workbook>')
 put('xl/worksheets/sheet1.xml','<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"><pane ySplit="2" topLeftCell="A3" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="3" width="32" customWidth="1"/><col min="4" max="13" width="21" customWidth="1"/></cols><sheetData>'+rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" '+(typeof v==='number'?'t="n"><v>'+v+'</v>':'t="inlineStr"><is><t>'+xml(v)+'</t></is>')+'</c>').join('')+'</row>').join('')+'</sheetData></worksheet>')
 return zipSync(files)
}
export function download(d){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([workbook(d)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 a.download='Bayan-'+d.month+'.xlsx'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}