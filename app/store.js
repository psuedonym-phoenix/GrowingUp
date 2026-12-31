'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const key=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,28)
const save=(file,data)=>{const tmp=file+'.'+process.pid+'.tmp';fs.writeFileSync(tmp,JSON.stringify(data));fs.renameSync(tmp,file)}
const read=file=>fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')):{}
const norm=p=>process.platform==='win32'?path.resolve(p).toLowerCase():path.resolve(p)
const stamp=s=>[Number(s.size),String(s.mtimeNs)]
const same=(a,b)=>!!(a&&b&&a[0]===b[0]&&(typeof a[1]==='number'?a[1]===Number(b[1]):a[1]===String(b[1])))
function projectDir(root,home,legacy){
 const id=norm(root),name=path.basename(root).replace(/[^A-Za-z0-9_-]/g,'_').slice(0,35)+'-'+key(id).slice(0,12)
 const folder=path.join(home,'ProjectsMusic',name)
 fs.mkdirSync(path.join(folder,'cache'),{recursive:true})
 if(!fs.existsSync(path.join(folder,'scan-index.json'))){
  for(const base of [...new Set([legacy,home])]){
   const projects=path.join(base,'Projects')
   if(!fs.existsSync(projects))continue
   for(const sub of fs.readdirSync(projects,{withFileTypes:true})){
    if(!sub.isDirectory())continue
    const dir=path.join(projects,sub.name)
    try{
     const choice=read(path.join(dir,'choices.json'))
     if(!choice.source||norm(choice.source)!==id)continue
     const index=read(path.join(dir,'scan-index.json'))
     if(!index.records||norm(index.root)!==id)continue
     console.log('Importing previous project. Original files stay in place.')
     for(const r of index.records){
      if(!/^[0-9a-f]{28}$/.test(r.id))continue
      const list=r.faces.length?r.faces.flatMap((_,j)=>[j+'_square',j+'_vertical']):['full']
      for(const kind of list){
       const file=r.id+'_'+kind+'.jpg',source=path.join(dir,'cache',file)
       if(fs.existsSync(source))fs.copyFileSync(source,path.join(folder,'cache',file))
      }
     }
     save(path.join(folder,'choices.json'),choice)
     save(path.join(folder,'scan-index.json'),index)
     return folder
    }catch(err){console.warn('Skipping unreadable old project',sub.name,err.message)}
   }
  }
 }
 return folder
}
module.exports={fs,path,crypto,key,save,read,norm,stamp,same,projectDir}
