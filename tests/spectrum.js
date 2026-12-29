import test from 'node:test'
import assert from 'node:assert/strict'
import {createSpectrum} from '../public/features/study/spectrum.js'

test('Phone audio preprocessing matches the direct 400-point transform for every frequency',()=>{
 const power=createSpectrum()
 const tone=Float32Array.from({length:800},(_,i)=>.21*Math.sin(.34*i)+.51*Math.cos(.731*i))
 const click=new Float32Array(512);click[201]=.3
 for(const signal of [tone,click,new Float32Array(440)]){
  for(const center of [0,160,320,signal.length]){
   const bins=power(signal,center)
   for(let k=0;k<=200;k++){
    let re=0,im=0
    for(let n=0;n<400;n++){
     const x=(signal[Math.abs(n+center-200)]||0)*(.5-.5*Math.cos(Math.PI*n/200))
     re+=x*Math.cos(Math.PI*k*n/200)
     im+=x*Math.sin(Math.PI*k*n/200)
    }
    const expected=re*re+im*im
    assert.ok(Math.abs(bins[k]-expected)<1e-7*(1+expected))
   }
  }
 }
})
