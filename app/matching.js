'use strict'
const {path,fs,crypto}=require('./store'),{compare}=require('./core')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const SHA='0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79'
const NAME='face_recognition_sface_2021dec.onnx'
const DETECTOR='https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
async function model(home,legacy,recognizer=false){
 const file=recognizer?NAME:'face_landmarker.task'
 function valid(b){
  return recognizer?crypto.createHash('sha256').update(b).digest('hex')===SHA:b.length>1000000&&b.includes('face_detector.tflite')&&b.includes('landmark')
 }
 for(const base of [home,legacy]){
  const p=path.join(base,file)
  if(fs.existsSync(p)&&valid(fs.readFileSync(p)))return p
 }
 const p=path.join(home,file)
 if(fs.existsSync(p))throw Error('The model file is invalid. Move it aside and try again. '+p)
 const urls=recognizer?['https://huggingface.co/opencv/face_recognition_sface/resolve/main/'+NAME,'https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_recognition_sface/'+NAME]:[DETECTOR]
 let last
 for(const url of urls){
  try{
   console.log('Downloading',file)
   const res=await fetch(url,{signal:AbortSignal.timeout(140000)})
   if(!res.ok)throw Error(res.statusText)
   const buffer=Buffer.from(await res.arrayBuffer())
   if(!valid(buffer))throw Error('Incomplete download')
   fs.writeFileSync(p+'.part',buffer);fs.renameSync(p+'.part',p)
   return p
  }catch(e){last=e}
 }
 throw Error('Could not download '+file+'. '+last.message+'. Save '+urls[0]+' to '+p+' and retry.')
}
class Recognizer{
 async init(home,legacy){
  const p=await model(home,legacy,true)
  this.ort=require('onnxruntime-node')
  this.session=await this.ort.InferenceSession.create(fs.readFileSync(p),{executionProviders:['cpu'],intraOpNumThreads:2})
 }
 async embed(data){
  const im=await loadImage(data),canvas=createCanvas(112,112),ctx=canvas.getContext('2d')
  // Existing square previews already have level eyes at the same spacing.
  const s=35.2372/(im.width*.272)
  ctx.drawImage(im,55.913-im.width*.5*s,51.599-im.height*.415*s,im.width*s,im.height*s)
  const rgb=ctx.getImageData(0,0,112,112).data,n=112*112,pixels=new Float32Array(3*n)
  for(let i=0;i<n;i++)for(let c=0;c<3;c++)pixels[c*n+i]=rgb[4*i+c]
  const vars=await this.session.run({[this.session.inputNames[0]]:new this.ort.Tensor('float32',pixels,[1,3,112,112])})
  const v=vars[this.session.outputNames[0]].data,d=Math.hypot(...v)
  if(v.length!==128||!(d>1e-8))throw Error('Invalid SFace feature vector.')
  return Float64Array.from(v,x=>x/d)
 }
}
class Matching{
 constructor(p,old={}){
  this.p=p;this.byId=new Map(p.items.map((it,i)=>[it.id,i]))
  this.refs=Object.fromEntries(Object.entries(old.references||{}).filter(([k,j])=>p.items[this.byId.get(k)]?.faces[j]))
  this.hits={}
  if(Object.keys(this.refs).length&&Object.keys(this.refs).length===Object.keys(old.references).length&&old.model===SHA){
   for(const [k,h] of Object.entries(old.results||{}))if(p.items[this.byId.get(k)]?.faces.length===h.scores.length)this.hits[k]=h
  }
  this.enabled=!!(old.enabled&&Object.keys(this.hits).length)
  this.status={running:false};this.vectors=new Map()
 }
 info(){
  return {references:Object.entries(this.refs).map(([k,j])=>({i:this.byId.get(k),j})),enabled:this.enabled,status:this.status,
   available:Object.keys(this.hits).length,strong:Object.values(this.hits).filter(h=>h.strong).length,pending:this.p.items.filter(it=>it.faces.length&&!this.hits[it.id]).length}
 }
 saved(){return {references:this.refs,model:SHA,results:this.hits,enabled:this.enabled}}
 effective(it){
  if(!this.enabled||it.pick!=null||!it.faces.length)return it
  const ref=this.refs[it.id],hit=this.hits[it.id]
  if(ref!=null)return {...it,pick:ref,pinned:false}
  if(!hit?.strong)return {...it,pick:-1,pinned:false}
  return it.faces.length>1?{...it,pick:hit.best,pinned:false}:it
 }
 action({action,i,j,enabled}){
  if(this.status.running||this.p.status.running)throw Error('Wait for the current job to finish.')
  if(action==='run'){
   if(!Object.keys(this.refs).length)throw Error('Choose a reference face first.')
   this.status={running:true,message:'Preparing local recognition…'}
   this.run().catch(e=>this.status={running:false,error:e.message})
   return this.p.info()
  }else if(action==='toggle'){
   if(!Object.keys(this.hits).length)throw Error('Find matches first.')
   this.enabled=!!enabled
  }else if(['clear','add','remove'].includes(action)){
   if(action==='clear'){this.refs={};this.vectors.clear();this.engine=null}
   else{
    const it=this.p.items[i]
    if(!Number.isInteger(i)||!Number.isInteger(j)||!it?.faces[j])throw Error('Invalid reference.')
    if(action==='add'){
     if(this.refs[it.id]==null&&Object.keys(this.refs).length>=24)throw Error('Up to 24 reference photos are supported.')
     this.refs[it.id]=j
    }else delete this.refs[it.id]
   }
   this.hits={};this.enabled=false;this.status={running:false}
  }else throw Error('Invalid action.')
  this.p.persist();return this.p.info()
 }
 async vector(id,j){
  const k=id+'_'+j
  if(!this.vectors.has(k))this.vectors.set(k,await this.engine.embed(await this.p.photo(this.byId.get(id),String(j),'square')))
  return this.vectors.get(k)
 }
 async run(){
  if(!this.engine){const e=new Recognizer();await e.init(this.p.home,this.p.legacy);this.engine=e}
  const refs=[]
  for(const [k,j] of Object.entries(this.refs))refs.push(await this.vector(k,j))
  const list=this.p.items.filter(it=>it.faces.length&&!this.hits[it.id]),newHits={...this.hits}
  for(const [i,item] of list.entries()){
   this.status.message='Comparing locally · '+(i+1)+' of '+list.length
   const vectors=[]
   for(let j=0;j<item.faces.length;j++)vectors.push(await this.vector(item.id,j))
   newHits[item.id]=compare(vectors,refs)
  }
  this.hits=newHits;this.p.persist();this.status={running:false}
 }
}
module.exports={Matching,model,Recognizer}
