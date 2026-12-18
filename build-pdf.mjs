import {copyFileSync} from 'node:fs'
copyFileSync('node_modules/fflate/esm/browser.js','public/fflate.js')
copyFileSync('node_modules/fflate/LICENSE','public/fflate-license.txt')
for(const name of ['pdf','pdf.worker']){
 copyFileSync('node_modules/pdfjs-dist/build/'+name+'.min.mjs','public/'+name+'.js')
}
copyFileSync('node_modules/pdfjs-dist/LICENSE','public/pdf-license.txt')
copyFileSync('node_modules/jsqr/dist/jsQR.js','public/jsQR.js')
copyFileSync('node_modules/jsqr/LICENSE','public/jsQR-license.txt')
