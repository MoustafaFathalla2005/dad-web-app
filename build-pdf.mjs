import {copyFileSync} from 'node:fs'
copyFileSync('node_modules/fflate/esm/browser.js','public/fflate.js')
copyFileSync('node_modules/fflate/LICENSE','public/fflate-license.txt')
for(const name of ['pdf','pdf.worker']){
 copyFileSync('node_modules/pdfjs-dist/build/'+name+'.min.mjs','public/'+name+'.js')
}
copyFileSync('node_modules/pdfjs-dist/LICENSE','public/pdf-license.txt')
copyFileSync('node_modules/jsqr/dist/jsQR.js','public/jsQR.js')
copyFileSync('node_modules/jsqr/LICENSE','public/jsQR-license.txt')

// Lazy OCR resources are served locally, never preloaded at login.
for(const [src,dest] of [
 ['tesseract.js/dist/tesseract.esm.min.js','reader.js'],
 ['tesseract.js/dist/worker.min.js','worker.js'],
 ['tesseract.js-core/tesseract-core-lstm.wasm.js','core.js'],
 ['tesseract.js/LICENSE.md','license.txt'],
 ['tesseract.js-core/LICENSE','core-license.txt'],
 ['tesseract.js/dist/worker.min.js.LICENSE.txt','worker-license.txt'],
 ['@tesseract.js-data/ara/4.0.0_best_int/ara.traineddata.gz','ara.traineddata.gz']
])copyFileSync('node_modules/'+src,'public/'+(dest==='ara.traineddata.gz'?dest:'ocr-'+dest))

// On-demand speech runtime. The lesson and its audio are never part of this bundle.
for(const name of ['ort.wasm.min.mjs','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm'])
 copyFileSync('node_modules/onnxruntime-web/dist/'+name,'public/'+name)
copyFileSync('node_modules/@breezystack/lamejs/dist/lamejs.js','public/mp3-encoder.js')
copyFileSync('node_modules/@breezystack/lamejs/LICENSE','public/mp3-license.txt')
