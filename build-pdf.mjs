import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
copyFileSync('node_modules/fflate/esm/browser.js','public/fflate.js')
copyFileSync('node_modules/fflate/LICENSE','public/fflate-license.txt')
for(const name of ['pdf','pdf.worker']){
 // PDF text positioning on browsers without Math.sumPrecise, including workers.
 const source=readFileSync('node_modules/pdfjs-dist/build/'+name+'.min.mjs','utf8')
 const sum='(Math.sumPrecise??(values=>{let s=0,c=0;for(const n of values){const t=s+n;c+=Math.abs(s)>=Math.abs(n)?(s-t)+n:(n-t)+s;s=t}return s+c}))'
 writeFileSync('public/'+name+'.js',source.replaceAll('Math.sumPrecise(',sum+'('))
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

// Optional local inference. Never prefetch weights with the application shell.
copyFileSync('node_modules/@huggingface/transformers/dist/transformers.min.js','public/bayan-transformers.js')
copyFileSync('node_modules/@huggingface/transformers/LICENSE','public/bayan-transformers-license.txt')
for(const ext of ['wasm','mjs']){
 const name='ort-wasm-simd-threaded.jsep.'+ext
 copyFileSync('node_modules/@huggingface/transformers/node_modules/onnxruntime-web/dist/'+name,'public/'+name)
}

copyFileSync('node_modules/@mlc-ai/web-llm/lib/index.js','public/web-llm.js')
copyFileSync('node_modules/@mlc-ai/web-llm/LICENSE','public/web-llm-license.txt')
