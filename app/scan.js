'use strict'
const {fs,path,crypto,key,save,read,norm,stamp,same}=require('./store')
const {image,measure,align,features,jpeg}=require('./photos')
const {dates}=require('./dates')
const ext=/\.(jpe?g|jpe|heic|heif|avif|png|webp|tiff?|bmp)$/i
async function pool(list,count,fn){
 let next=0
 await Promise.all(Array.from({length:Math.min(count,list.length)},async()=>{while(next<list.length)await fn(list[next++])}))
}
async function listFiles(root,blocked){
 const files=Object.create(null)
 async function walk(dir){
  for(const e of await fs.promises.readdir(dir,{withFileTypes:true})){
   const p=path.join(dir,e.name)
   if(e.isSymbolicLink()||blocked.has(norm(p)))continue
   if(e.isDirectory())await walk(p)
   else if(e.isFile()&&ext.test(e.name)){
    const st=await fs.promises.stat(p,{bigint:true})
    files[path.relative(root,p).split(path.sep).join('/')]=stamp(st)
   }
  }
 }
 await walk(root)
 return files
}
function fingerprint(p){
 return new Promise((resolve,reject)=>{
  const hash=crypto.createHash('sha256')
  fs.createReadStream(p).on('data',b=>hash.update(b)).on('error',reject).on('end',()=>resolve(hash.digest('hex')))
 })
}
class Scan{
 constructor(opt){
  Object.assign(this,opt)
  this.cache=path.join(opt.folder,'cache')
  this.index=path.join(opt.folder,'scan-index.json')
  this.progress={message:'Reading the folder…',done:0,total:0,workers:0}
  this.jobs=[];this.active=new Map();this.cursor=0
 }
 async prepare(){
  const {root,home,legacy,threads,manual}=this
  const files=this.files=await listFiles(root,new Set([home,legacy].flatMap(b=>['ProjectsMusic','Projects','.venv','AudioV1','runtime'].map(s=>norm(path.join(b,s))))))
  const names=Object.keys(files).sort()
  if(!names.length)throw Error('No supported photographs in this folder.')
  let old={}
  try{old=this.rescan?{}:read(this.index)}catch{}
  const available=new Map(),hashes=new Map(),errors=this.errors=Object.create(null),dupes=this.duplicates=Object.create(null)
  for(const r of old.records||[]){available.set(r.hash,r);hashes.set(r.file,r.hash)}
  for(const [n,h] of Object.entries(old.duplicates||{}))hashes.set(n,h)
  const pending=[]
  for(const name of names){
   if(same(old.files?.[name],files[name])){
    if(hashes.has(name))continue
    if(old.errors?.[name]){errors[name]=old.errors[name];continue}
   }
   hashes.delete(name)
   const uid=key(JSON.stringify([name,files[name]]))
   let checkpoint
   if(!this.rescan)try{checkpoint=read(path.join(this.cache,uid+'.json'))}catch{}
   if(checkpoint?.hash&&checkpoint.file===name&&(!checkpoint.manual_only||manual)){
    available.set(checkpoint.hash,checkpoint);hashes.set(name,checkpoint.hash)
   }else pending.push(name)
  }
  Object.assign(this.progress,{message:'Checking new files for duplicates…',total:pending.length})
  await pool(pending,threads,async name=>{
   try{hashes.set(name,await fingerprint(path.join(root,name)))}catch(e){errors[name]=e.message}
   this.progress.done++
  })
  const groups=new Map()
  for(const n of names){const h=hashes.get(n);if(!h)continue;if(!groups.has(h))groups.set(h,[]);groups.get(h).push(n)}
  this.rows=[]
  for(const [h,ns] of groups){
   const r=available.get(h),name=ns.includes(r?.file)?r.file:ns[0]
   for(const n of ns)if(n!==name)dupes[n]=h
   if(r&&(!r.manual_only||manual)&&/^[a-f0-9]{28}$/.test(r.id)&&fs.existsSync(path.join(this.cache,r.id+(r.faces.length?'_0_square.jpg':'_full.jpg')))){
    this.rows.push({...r,file:name,stat:files[name]});continue
   }
   this.jobs.push({file:name,hash:h,stat:files[name],id:key(JSON.stringify([name,files[name]]))})
  }
  Object.assign(this.progress,{done:0,total:this.jobs.length,reused:this.rows.length,message:'Preparing face detection…'})
  console.log(this.rows.length+' saved records reused. '+this.jobs.length+' photos to analyse.')
  if(!this.jobs.length)return this.finish()
  if(manual){
   this.progress.message='Preparing manual review…'
   await pool(this.jobs,threads,async r=>{try{const im=await image(path.join(root,r.file));await this.store(r,im,[])}catch(e){this.skip(r,e)}})
   return this.finish()
  }
  await this.ensureDetector()
  Object.assign(this.progress,{message:'Finding faces and comparing angles…',workers:Math.min(threads,this.jobs.length),features})
 }
 skip(r,e){this.errors[r.file]=e.message;this.progress.done++}
 async next(){
  if(this.progress.ready)return null
  while(this.cursor<this.jobs.length){
   const i=this.cursor++,r=this.jobs[i]
   try{
    const im=await image(path.join(this.root,r.file))
    const data=await jpeg(im);this.active.set(i,{im,r})
    return {i,data}
   }catch(e){this.skip(r,e)}
  }
  if(this.progress.done===this.jobs.length)await this.finish()
  return null
 }
 async submit(i,faces){
  const task=this.active.get(i)
  if(!task||!Array.isArray(faces)||faces.length>64)throw Error('Invalid scan response.')
  this.active.delete(i)
  for(const xy of faces)if(!Array.isArray(xy)||xy.length!==features.length+2||xy.some(v=>!Array.isArray(v)||v.length!==2||!v.every(x=>Number.isFinite(x)&&Math.abs(x)<5)))throw Error('Unexpected landmark data.')
  try{await this.store(task.r,task.im,faces)}catch(e){this.skip(task.r,e)}
  if(this.progress.done===this.jobs.length)await this.finish()
 }
 async store(r,im,points){
  const f=path.join(this.root,r.file)
  Object.assign(r,await dates(f,r.file),{manual_only:!!this.manual,faces:points.map(xy=>measure(im,xy))})
  for(const [j,face] of r.faces.entries())for(const [shape,w,h] of [['square',280,280],['vertical',216,384]]){
   const data=await align(im,face,w,h).canvas.encode('jpeg',88)
   await fs.promises.writeFile(path.join(this.cache,r.id+'_'+j+'_'+shape+'.jpg'),data)
  }
  if(!points.length)await fs.promises.writeFile(path.join(this.cache,r.id+'_full.jpg'),await jpeg(im,360))
  save(path.join(this.cache,r.id+'.json'),r)
  this.rows.push(r);this.progress.done++
 }
 async finish(){
  if(this.finished)return
  this.finished=true
  try{
   const {files,rows,duplicates,errors}=this
   fs.writeFileSync(path.join(this.folder,'scan-log.txt'),rows.length+' readable, '+this.jobs.length+' processed, '+Object.keys(duplicates).length+' copies, '+Object.keys(errors).length+' errors.\r\n'+Object.entries(errors).map(a=>a.join(' | ')).join('\r\n'))
   if(!rows.length)throw Error('No readable pictures. See scan-log.txt in '+this.folder)
   rows.sort((a,b)=>(a.date||'z').localeCompare(b.date||'z')||a.file.localeCompare(b.file))
   save(this.index,{version:2,root:norm(this.root),files,duplicates,errors,records:rows})
   await this.complete(rows)
   this.progress.ready=true
  }catch(e){this.progress.error=e.message;throw e}
 }
}
module.exports={Scan,pool}
