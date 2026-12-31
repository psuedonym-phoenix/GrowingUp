'use strict'
const assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const {createHash}=require('node:crypto')
const {mix}=require('../app/movie')
const {MorphPool,threadsFor}=require('../app/morph')

// Reference hashes from the original single-thread renderer, including
// fractional pixel positions and a last stripe shorter than 16 rows.
const expected=[
 '42e277a7662d0ecd20c4e26be226af5406d84d2df158e3fdc43ef33dbb37e5a1',
 '9adac66fa7b717aa29d3f93cf8de18914bcae4b98947b4591c0b56495e613133',
 '45df9ee2474541564488977313b9d8d1acd309d262e5d90e3910e2e21fca8117',
 '4e24d055d81df24480fdd4e584ba77c5e967762d0b7a8b5029eb51b31f7df8e4',
 'daccd1f64630b4610e41f1dba579c9ce231d0a4de3afda59c3cdb6275ae7f4dc'
]
const w=137,h=229
function input(n){
 const canvas=createCanvas(w,h),ctx=canvas.getContext('2d')
 const img=ctx.createImageData(w,h)
 for(let i=0;i<w*h;i++){
  img.data[i*4]=(i*37+n*77)%256
  img.data[i*4+1]=(i*29+n*31)%256
  img.data[i*4+2]=(i*13+n*89)%256
  img.data[i*4+3]=255
 }
 ctx.putImageData(img,0,0)
 return {tx:w/2,ty:h*.42,dist:w*.32,canvas,pose:[.1,.2,0,0],norm:[[-.5,0],[.5,0],[.02*n,.7],[.36,.51+n*.072],[-.2+n*.1,1.1]]}
}
const hash=c=>createHash('sha256').update(c.data()).digest('hex')
async function check(){
 assert.equal(threadsFor(1080,1920,12,1024**3),6)
 assert.equal(threadsFor(1080,1920,2,1024**3),1)
 assert.equal(threadsFor(1080,1920,8,100*1024**2),1)
 assert.equal(threadsFor(320,240,8,1024**3),1)
 const a=input(0),b=input(1),pool=new MorphPool(w,h,3)
 try{
  const fade=mix(a,b,w,h,false,pool)
  assert.equal(hash(fade(.5)),hash(mix(a,{...b,pose:null},w,h,true,pool)(.5)))
  assert.equal(pool.data,undefined)
  const single=mix(a,b,w,h,true),parallel=mix(a,b,w,h,true,pool)
  const snapshot=createCanvas(w,h)
  for(const [i,t] of [.01,.175,.5,.863,.99].entries()){
   assert.equal(hash(single(t)),expected[i])
   const frame=await parallel(t)
   assert.equal(hash(frame),expected[i])
   snapshot.getContext('2d').drawImage(frame,0,0)
   assert.equal(hash(snapshot),expected[i])
  }
  assert.equal(pool.helpers.length,3)
  const next=mix(b,a,w,h,true,pool)
  assert.equal(hash(await next(.7)),hash(mix(b,a,w,h,true)(.7)))
  // Simulate loss of one helper between frames. The current frame is redrawn
  // in full with the same inputs and later transitions use the serial path.
  await pool.helpers[0].worker.terminate()
  assert.equal(hash(await next(.25)),hash(mix(b,a,w,h,true)(.25)))
  assert.equal(pool.helpers.length,0)
  assert.equal(hash(await mix(a,b,w,h,true,pool)(.5)),expected[2])
 }finally{await pool.close()}
 console.log('Reference pixels, live preview, pool reuse, fallback and cleanup passed.')
}
check().catch(e=>{console.error(e);process.exitCode=1})
