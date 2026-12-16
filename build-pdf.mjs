import {copyFileSync} from 'node:fs'
for(const name of ['pdf','pdf.worker']){
 copyFileSync('node_modules/pdfjs-dist/build/'+name+'.min.mjs','public/'+name+'.js')
}
copyFileSync('node_modules/pdfjs-dist/LICENSE','public/pdf-license.txt')