// 400 samples at 16 kHz. Factor n = 16m + j, so the inner transform
// depends only on k modulo 25. Reuse buffers across frames on small phones.
export function createSpectrum(){
 const window=Float64Array.from({length:400},(_,i)=>.5-.5*Math.cos(Math.PI*i/200))
 const cos=Float64Array.from({length:400},(_,i)=>Math.cos(Math.PI*i/200))
 const sin=Float64Array.from({length:400},(_,i)=>Math.sin(Math.PI*i/200))
 const frame=new Float64Array(400),real=new Float64Array(400),imag=new Float64Array(400)
 const bins=new Float32Array(201)
 return function power(signal,center){
  for(let n=0;n<400;n++)frame[n]=window[n]*(signal[Math.abs(center+n-200)]||0)
  for(let k=0;k<25;k++){
   for(let j=0;j<16;j++){
    let a=0,b=0,phase=0
    for(let n=j;n<400;n+=16){
     a+=frame[n]*cos[phase];b+=frame[n]*sin[phase]
     phase+=16*k
     if(phase>=400)phase-=400
    }
    real[k*16+j]=a;imag[k*16+j]=b
   }
  }
  for(let k=0;k<=200;k++){
   let a=0,b=0,phase=0
   for(let j=0,i=(k%25)*16;j<16;j++,i++){
    a+=real[i]*cos[phase]-imag[i]*sin[phase]
    b+=real[i]*sin[phase]+imag[i]*cos[phase]
    phase+=k
    if(phase>=400)phase-=400
   }
   bins[k]=a*a+b*b
  }
  return bins
 }
}
