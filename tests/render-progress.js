'use strict'
const assert=require('node:assert/strict'),os=require('node:os')
const {fs,path,stamp}=require('../app/store')
const {startRender}=require('../app/render-job'),{defaults}=require('../app/project')
const {frames}=require('../app/movie'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const {setTimeout:delay}=require('node:timers/promises')
async function check(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'gu-progress-'))
 try{
  const timeline=['#d9534f','#32a66b','#426dcb'].map((color,i)=>{
   const name='photo-'+i+'.png',file=path.join(root,name),c=createCanvas(900,900),ctx=c.getContext('2d')
   ctx.fillStyle=color;ctx.fillRect(0,0,900,900)
   ctx.fillStyle='white';ctx.fillRect(300+i*20,250,60,80)
   fs.writeFileSync(file,c.toBuffer('image/png'))
   return {file:name,day:'2022-0'+(i+1)+'-01',stat:stamp(fs.statSync(file,{bigint:true})),pick:0,faces:[{xy:[[.35,.4],[.65,.4],[.5+i*.025,.58]],pose:[0,0]}]}
  })
  const s={...defaults,shape:'vertical',pace:'quick',mode:'morph'},job=startRender(root,root,timeline,s)
  let ticks=0,last=0,lastEncoded=0,lastRev=0,previews=[],stages=new Set(),maxGap=0,lastTick=Date.now()
  // Handle early errors while polling as well as final success.
  const done=job.promise.catch(e=>e)
  while(job.status.running){
   await delay(100)
   const now=Date.now();maxGap=Math.max(maxGap,now-lastTick);lastTick=now;ticks++
   const p=job.status;stages.add(p.stage)
   assert(p.generated>=last&&p.encoded>=lastEncoded);last=p.generated;lastEncoded=p.encoded
   assert(p.percent<100||!p.running)
   if(p.previewRevision!==lastRev){
    const jpeg=job.preview;lastRev=p.previewRevision
    const im=await loadImage(jpeg);assert(im.width<=440&&im.height<=440)
    const c=createCanvas(im.width,im.height),ctx=c.getContext('2d');ctx.drawImage(im,0,0)
    previews.push(Array.from(ctx.getImageData(Math.floor(im.width/2),Math.floor(im.height/2),1,1).data))
   }
  }
  const file=await done;if(file instanceof Error)throw file
  assert(fs.statSync(file).size>0);assert.equal(job.status.percent,100)
  assert.equal(job.status.generated,frames(timeline.length,s));assert.equal(job.status.encoded,job.status.total)
  assert(ticks>=3);assert(previews.length>=2);assert.notDeepEqual(previews[0],previews.at(-1))
  assert(stages.has('Rendering transition')||stages.has('Calculating transition'))
  assert(maxGap<2000,'Server event loop blocked for '+maxGap+'ms')
  console.log('PASS: 1080p morph worker, changing actual JPEG previews, encoder progress and responsive event loop. Max timer gap '+maxGap+'ms.')
  // A missing source must report failure, not hang or succeed.
  const bad=startRender(root,root,[{...timeline[0],file:'missing.png'},timeline[1]],s,[160,256])
  await assert.rejects(bad.promise);assert.equal(bad.status.running,false);assert.notEqual(bad.status.percent,100)
 }finally{fs.rmSync(root,{recursive:true,force:true})}
}
check().catch(e=>{console.error(e);process.exitCode=1})
