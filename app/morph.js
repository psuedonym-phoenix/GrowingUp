'use strict'
// Keep the worker free of image libraries. Each helper sees the same aligned
// portraits, displacements and destination, and owns complete rows at a time.
const {Worker,parentPort,workerData}=require('node:worker_threads')
const os=require('node:os')

function blendRows({w,h,A,B,X,Y,D},t,start,end){
 const inv=1-t,row=w*4,right=w-1.001,bottom=h-1.001
 function bilinear(src,i,u,v){
  return (1-v)*(src[i]+u*(src[i+4]-src[i]))+v*(src[i+row]+u*(src[i+row+4]-src[i+row]))
 }
 for(let y=start;y<end;y++)for(let x=0;x<w;x++){
  const k=y*w+x,i=k*4,dx=X[k],dy=Y[k]
  D[i+3]=255
  if(Math.abs(dx)+Math.abs(dy)<.025){
   D[i]=inv*A[i]+t*B[i]
   D[i+1]=inv*A[i+1]+t*B[i+1]
   D[i+2]=inv*A[i+2]+t*B[i+2]
   continue
  }
  const ax=Math.max(0,Math.min(right,x-t*dx)),ay=Math.max(0,Math.min(bottom,y-t*dy))
  const bx=Math.max(0,Math.min(right,x+inv*dx)),by=Math.max(0,Math.min(bottom,y+inv*dy))
  const x0=ax|0,y0=ay|0,x1=bx|0,y1=by|0
  const p=(y0*w+x0)*4,q=(y1*w+x1)*4
  // Coordinates are clamped positive. Fractional distances are identical for
  // all three channels, so compute them once without floating-point remainder.
  const u=ax-x0,v=ay-y0,r=bx-x1,s=by-y1
  for(let c=0;c<3;c++)D[i+c]=inv*bilinear(A,p+c,u,v)+t*bilinear(B,q+c,r,s)
 }
}
function threadsFor(w,h,cores=os.availableParallelism(),free=os.freemem()){
 if(w*h<250000||free<512*1024*1024)return 1
 return Math.max(1,Math.min(6,cores-1))
}
function allocate(w,h){
 const bytes=w*h*4
 const pixels=()=>new Uint8ClampedArray(new SharedArrayBuffer(bytes))
 const offsets=()=>new Float32Array(new SharedArrayBuffer(bytes))
 return {w,h,A:pixels(),B:pixels(),D:pixels(),X:offsets(),Y:offsets(),cursor:new Int32Array(new SharedArrayBuffer(4))}
}
if(workerData?.kind==='growing-up-morph'){
 const data=workerData.data
 parentPort.on('message',t=>{
  for(;;){
   const y=Atomics.add(data.cursor,0,16)
   if(y>=data.h)break
   blendRows(data,t,y,Math.min(y+16,data.h))
  }
  parentPort.postMessage('ready')
 })
}

// Reuse one bounded pool and one set of buffers across an entire export.
// Rendering waits for every stripe before reading D or reusing the buffers.
class MorphPool{
 constructor(w,h,count=threadsFor(w,h)){
  this.w=w;this.h=h;this.count=count;this.helpers=[]
 }
 buffers(){
  if(this.count<2)return null
  try{return this.data??=allocate(this.w,this.h)}
  catch(e){
   this.count=1
   console.warn('Shared pixels unavailable. Using one render thread.',e.message)
   return null
  }
 }
 start(){
  for(let i=0;i<this.count;i++){
   const worker=new Worker(__filename,{workerData:{kind:'growing-up-morph',data:this.data}})
   const helper={worker}
   this.helpers.push(helper)
   const fail=e=>{helper.error=e;helper.reject?.(e)}
   worker.on('error',fail)
   worker.on('exit',code=>fail(Error('Morph helper exited ('+code+')')))
   worker.on('message',()=>helper.resolve?.())
  }
 }
 async close(){
  this.count=1
  await Promise.all(this.helpers.splice(0).map(async helper=>{
   helper.resolve=helper.reject=null
   await helper.worker.terminate()
  }))
 }
 async blend(t){
  const data=this.data
  if(this.count>1){
   try{
    if(!this.helpers.length)this.start()
    Atomics.store(data.cursor,0,0)
    await Promise.all(this.helpers.map(helper=>new Promise((resolve,reject)=>{
     if(helper.error)return reject(helper.error)
     helper.resolve=resolve;helper.reject=reject
     helper.worker.postMessage(t)
    })))
    return
   }catch(e){
    // No helper may write into the fallback frame after a partial failure.
    await this.close()
    console.warn('Using one render thread.',e.message)
   }
  }
  blendRows(data,t,0,this.h)
 }
}
module.exports={blendRows,MorphPool,threadsFor}
