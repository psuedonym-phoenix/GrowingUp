// Synthetic 1080p export. No family photos or network access required.
'use strict'
const os=require('node:os'),assert=require('node:assert/strict')
const {fs,path,stamp}=require('../app/store')
const {frames,render}=require('../app/movie')
const {createCanvas}=require('@napi-rs/canvas')
const {defaults}=require('../app/project')
function sample(root,i){
 const file='sample-'+i+'.png',name=path.join(root,file)
 const side=1600,canvas=createCanvas(side,side),ctx=canvas.getContext('2d')
 const gradient=ctx.createLinearGradient(0,0,side,side)
 gradient.addColorStop(0,['#d55542','#93c4af','#a694bf','#365bab'][i%4])
 gradient.addColorStop(1,'#ebcd96')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,side,side)
 for(let j=0;j<250;j++){
  ctx.fillStyle='hsl('+((j*19+i*53)%360)+',45%,50%)'
  ctx.fillRect(j*53%side,(j*199+i*43)%side,30+j%64,55+j%25)
 }
 fs.writeFileSync(name,canvas.toBuffer('image/png'))
 const xy=[[.36,.4],[.64,.4]]
 for(let j=0;j<44;j++){
  const x=(j%8-3.5)*.067,y=(Math.floor(j/8)-2.5)*.09
  xy.push([.5+x+.015*Math.sin(i+j),.5+y+.012*Math.cos(i-j)])
 }
 return {file,stat:stamp(fs.statSync(name,{bigint:true})),day:'2022-0'+(1+i)+'-01',pick:0,faces:[{xy,pose:[0,0,0,0]}]}
}
async function main(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'gu-bench-'))
 try{
  const timeline=Array.from({length:4},(_,i)=>sample(root,i))
  const s={...defaults,shape:'vertical',mode:process.argv[2]||'morph',pace:'normal'}
  assert(['morph','fade'].includes(s.mode))
  const n=frames(timeline.length,s)
  const start=performance.now(),elapsed={},now=()=>performance.now()-start
  let stage='Startup',then=0,encoded=0,previews=0
  function mark(name){
   const t=now();elapsed[stage]=(elapsed[stage]||0)+(t-then);stage=name;then=t
  }
  const file=await render(root,root,timeline,s,()=>{},undefined,event=>{
   if(event.stage)mark(event.stage)
   if(event.encoded)encoded=event.encoded
   if(event.jpeg)previews++
  })
  mark('Complete')
  assert.equal(encoded,n);assert(fs.statSync(file).size>0)
  console.log(JSON.stringify({mode:s.mode,frames:n,seconds:+(then/1000).toFixed(2),fps:+(n*1000/then).toFixed(2),previews,
   stagesMs:Object.fromEntries(Object.entries(elapsed).map(([k,v])=>[k,Math.round(v)]))}))
 }finally{fs.rmSync(root,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1})
