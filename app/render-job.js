'use strict'
const {Worker}=require('node:worker_threads'),path=require('node:path')
const {frames}=require('./movie')
// The server stays responsive even when a high-resolution morph takes a long
// time. Keep only the most recent output-frame preview in memory.
function startRender(root,folder,timeline,settings,size){
 const startedAt=Date.now(),total=frames(timeline.length,settings)
 const status={running:true,percent:0,startedAt,lastProgressAt:startedAt,stage:'Starting renderer',generated:0,encoded:0,total,
  photo:1,photos:timeline.length,current:timeline[0].file,next:'',bytes:0,previewRevision:0,previewSession:require('node:crypto').randomUUID()}
 const job={status,preview:null,promise:null}
 job.promise=new Promise((resolve,reject)=>{
  let settled=false
  const fail=e=>{if(!settled){settled=true;reject(e)}}
  const worker=new Worker(path.join(__dirname,'render-worker.js'),{workerData:{root,folder,timeline,settings,size}})
  worker.on('message',event=>{
   if(settled)return
   if(event.type==='error')return fail(Error(event.error))
   if(event.type==='done'){settled=true;resolve(event.file);return}
   if(event.type==='preview'){
    job.preview=Buffer.from(event.jpeg);status.previewRevision++;return
   }
   if(event.type!=='progress')return
   const {stage,generated,encoded,photo,current,next,bytes}=event
   const advance=(stage!==undefined&&stage!==status.stage)||(photo!==undefined&&photo!==status.photo)||
    generated>status.generated||encoded>status.encoded||bytes>status.bytes
   for(const k of ['stage','photo','current','next'])if(event[k]!==undefined)status[k]=event[k]
   for(const k of ['generated','encoded','bytes'])if(Number.isFinite(event[k]))status[k]=Math.max(status[k],event[k])
   if(advance)status.lastProgressAt=Date.now()
   status.percent=Math.min(99,Math.floor(status.generated*100/total))
  })
  worker.on('error',fail)
  worker.on('exit',code=>{if(!settled)fail(Error('Renderer exited before completing (code '+code+').'))})
 }).then(file=>{Object.assign(status,{running:false,percent:100,file,stage:'Complete',lastProgressAt:Date.now()});return file},
  e=>{Object.assign(status,{running:false,error:e.message,stage:'Interrupted'});throw e})
 return job
}
module.exports={startRender}
