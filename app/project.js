'use strict'
const {fs,path,read,save,key}=require('./store'),{timeline,valid,age,bucket}=require('./core')
const {local,dates}=require('./dates'),{Matching}=require('./matching'),{image,align,jpeg}=require('./photos')
const movie=require('./movie')
const defaults={interval:'month',shape:'square',mode:'morph',pace:'normal',dob:'',dates:'full',music:'off',volume:65}
function settings(s){
 const v={...defaults}
 for(const k in defaults)if(s[k]!=null)v[k]=s[k]
 v.volume=Number(v.volume)
 if(!Number.isInteger(v.volume)||v.volume<0||v.volume>100)throw Error('Pick a volume from 0 to 100.')
 if(v.dob!==''&&(!valid(v.dob)||v.dob>local(new Date())))throw Error('Enter a valid date of birth.')
 for(const [k,arr] of Object.entries({shape:Object.keys(movie.sizes),pace:Object.keys(movie.pace),interval:['week','month','quarter','all'],mode:['fade','morph'],dates:['full','month','off'],music:['off',...movie.tracks]}))
  if(!arr.includes(v[k]))throw Error('Invalid '+k+' setting.')
 return v
}
class Project{
 constructor(opt,rows){
  Object.assign(this,opt)
  this.statefile=path.join(this.folder,'choices.json')
  const saved=read(this.statefile)
  if(typeof saved.settings?.dates==='boolean')saved.settings.dates='full'
  this.settings=settings(saved.settings||{})
  this.choices=saved.choices||{}
  this.blocked=new Set(saved.excluded||[])
  this.status={running:false,percent:0}
  this.items=rows.map(r=>{
   if(!/^[0-9a-f]{28}$/.test(r.id))throw Error('Incorrect project index. Use --rescan.')
   const it={...r,day:r.origin==='Camera'?r.date:'',pick:null,pinned:false}
   const c=this.choices[r.id]
   if(c&&(c.pick==null||c.pick<r.faces.length)){
    it.day=c.day||''
    if(r.origin!=='Camera'&&!c.confirmed&&c.day===r.date)it.day=''
    it.pick=c.pick??null;it.pinned=it.pick!==null&&it.pick!==-1&&(c.pinned??(r.faces.length<=1))
    if(c.manual)it.manual=c.manual
    it.dateSource=c.dateSource
   }
   return it
  })
  this.match=new Matching(this,opt.rescan?{}:saved.matching)
  this.dateCache=new Map()
  this.persist()
 }
 persist(){
  this.effective=this.items.map(r=>this.blocked.has(r.id)?{...r,pick:-1,pinned:false}:this.match.effective(r))
  this.order=timeline(this.effective,this.settings.interval)
  const chosen=this.order.map(i=>{const r=this.effective[i];return {id:r.id,file:r.file,date:r.day,face:r.pick||0,pinned:r.pinned}})
  save(this.statefile,{version:3,source:this.root,settings:this.settings,timeline:chosen,choices:this.choices,excluded:[...this.blocked],matching:this.match.saved()})
 }
 info(){
  const items=this.items.map((r,i)=>({
   i,name:r.file,day:r.day,raw:r.date,pick:this.blocked.has(r.id)?-1:r.pick,manual:r.manual?.xy||null,pinned:!this.blocked.has(r.id)&&r.pinned,
   faces:r.faces.map(({auto,score,notes})=>({auto,score,notes})),
   origin:r.day?(r.dateSource?'Confirmed · '+r.dateSource:r.date===r.day&&r.origin==='Camera'?'Camera · EXIF':'Confirmed by you'):
    r.origin==='Name'?'Suggested by filename or folder. Confirm the date taken.':r.origin==='Digitised'?'Digitisation date. Confirm the date taken.':'Enter the date taken.',
   effective:this.effective[i].pick,match:this.match.hits[r.id],age:age(this.settings.dob,r.day),slot:bucket(r.day,this.settings.interval)
  }))
  return {items,order:this.order,settings:this.settings,seconds:Math.round(movie.frames(this.order.length,this.settings)/30),folder:this.folder,title:path.basename(this.root),status:this.status,matching:this.match.info(),duplicates:this.dupes,errors:this.errors}
 }
 async datesFor(i){
  if(!this.dateCache.has(i)){const name=this.items[i].file;this.dateCache.set(i,await dates(path.join(this.root,name),name,true))}
  return this.dateCache.get(i)
 }
 bulk({ids,exclude}){
  if(this.status.running)throw Error('Wait for the current export.')
  if(!Array.isArray(ids)||!ids.length||ids.length>this.items.length||typeof exclude!=='boolean'||
      ids.some(i=>!Number.isInteger(i)||!this.items[i]))throw Error('Select photos in this project.')
  const previous=this.blocked,changed=[]
  this.blocked=new Set(previous)
  try{
   for(const i of new Set(ids)){
    const r=this.items[i]
    if(exclude)this.blocked.add(r.id)
    else{
     this.blocked.delete(r.id)
     if(r.pick===-1){
      changed.push([i,r,this.choices[r.id]])
      this.items[i]={...r,pick:null,pinned:false}
      this.choices[r.id]={...this.choices[r.id],pick:null,pinned:false}
     }
    }
   }
   this.persist()
   return this.info()
  }catch(e){
   this.blocked=previous
   for(const [i,r,c] of changed){this.items[i]=r;this.choices[r.id]=c}
   this.effective=this.items.map(r=>previous.has(r.id)?{...r,pick:-1,pinned:false}:this.match.effective(r))
   this.order=timeline(this.effective,this.settings.interval)
   throw e
  }
 }
 async update(d){
  if(this.status.running)throw Error('Wait for the current export.')
  if(d.settings)this.settings=settings(d.settings)
  if('i' in d){
   const it=this.items[d.i]
   if(!Number.isInteger(d.i)||!it)throw Error('Select an available photo.')
   let {day,pick,pinned,manual}=d,src=''
   if('dateOnly' in d||'confirmGuess' in d){
    if(it.day||it.pick===-1||this.blocked.has(it.id))throw Error('This picture is no longer awaiting a date.')
    pick=it.pick;pinned=it.pinned;manual=it.manual?.xy
    if('confirmGuess' in d){
     if(it.pick===-2||it.faces.length!==1||!it.date||d.confirmGuess!==it.date)throw Error('Check this date in the editor.')
     day=it.date;src=it.origin==='Digitised'?'Digitised · EXIF':'Filename or folder'
     if(!this.match.enabled)pick=0
    }else{
     day=d.dateOnly;src=d.source||'Manual entry'
     if(src!=='Manual entry'&&!(await this.datesFor(d.i)).some(x=>x.source===src&&x.day===day))throw Error('This date is unavailable.')
    }
    if(!valid(day))throw Error('Enter the capture date.')
   }
   if(pick!==null&&(!Number.isInteger(pick)||pick< -2||pick>=it.faces.length))throw Error('Invalid face.')
   if(pick===-1)return this.bulk({ids:[d.i],exclude:true})
   if(day!==''&&!valid(day))throw Error('Enter a valid date.')
   const c={day,pick,pinned:!!pinned&&pick!==null&&pick!==-1,confirmed:!!day}
   if(src)c.dateSource=src
   else if(day===it.day&&it.dateSource)c.dateSource=it.dateSource
   if(pick===-2){
    if(!Array.isArray(manual)||manual.length!==2||manual.some(pt=>!Array.isArray(pt)||pt.length!==2||!pt.every(x=>Number.isFinite(x)&&x>=0&&x<=1)))throw Error('Mark both eyes.')
    manual.sort((a,b)=>a[0]-b[0]);if(manual[1][0]-manual[0][0]<.007)throw Error('Choose two separate eyes.')
    c.manual={xy:manual,score:60}
   }
   this.blocked.delete(it.id)
   delete it.manual;delete it.dateSource;Object.assign(it,c);this.choices[it.id]=c
  }
  this.persist()
  return this.info()
 }
 async photo(i,j,shape){
  const it=this.items[i],cache=path.join(this.folder,'cache'),p=path.join(this.root,it.file)
  if(j==='original')return jpeg(await image(p,1600))
  if(j==='full')return fs.promises.readFile(path.join(cache,it.id+'_full.jpg'))
  if(j==='-2'){
   const file=path.join(cache,it.id+'_eyes_'+key(JSON.stringify(it.manual.xy))+'_'+shape+'.jpg')
   if(!fs.existsSync(file)){
    const a=align(await image(p),it.manual,...(shape==='square'?[280,280]:[216,384]))
    await fs.promises.writeFile(file,await a.canvas.encode('jpeg',90))
   }
   return fs.promises.readFile(file)
  }
  return fs.promises.readFile(path.join(cache,it.id+'_'+j+'_'+shape+'.jpg'))
 }
 export(){
  if(this.status.running||this.match.status.running)throw Error('Wait for the current job to finish.')
  if(this.order.length<2)throw Error('Select at least two dated pictures.')
  this.status={running:true,percent:0}
  this.job=movie.render(this.root,this.folder,this.order.map(i=>this.effective[i]),this.settings,n=>this.status.percent=n).then(file=>{
   console.log('Saved',file);this.status={running:false,percent:100,file}
  }).catch(e=>{console.error(e.message);this.status={running:false,error:e.message}})
  return this.status
 }
}
module.exports={Project,defaults,settings}
