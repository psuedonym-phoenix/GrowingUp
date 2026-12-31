// Test the real review script with a minimal DOM and the local HTTP server.
// All scans and faces in this file are synthetic.
const {fs,path,projectDir,save,stamp,key}=require('../app/store'),os=require('node:os')
const {serve}=require('../app/main'),assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const {spawn}=require('node:child_process')
async function check(){
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'gu-test-')),root=path.join(home,'pictures'),legacy=home
 fs.mkdirSync(root)
 const old=path.join(home,'Projects','before'),cache=path.join(old,'cache')
 fs.mkdirSync(cache,{recursive:true})
 const names=['20220101-1.jpg','20220203-2.jpg','20220303-3.jpg','20220403-4.jpg','20220503-5.jpg','20220719-guess.jpg','undated.jpg']
 const files={},records=[]
 names.forEach((file,i)=>{
  const canvas=createCanvas(360,360),ctx=canvas.getContext('2d')
  ctx.fillStyle='#42877a';ctx.fillRect(0,0,360,360);ctx.fillStyle='#ffdf97';ctx.fillRect(80,80,180+i,175)
  const bytes=canvas.toBuffer('image/jpeg',90),photo=path.join(root,file),id=key(file)
  fs.writeFileSync(photo,bytes);const stat=files[file]=stamp(fs.statSync(photo,{bigint:true}));stat[1]=Number(stat[1])
  const faces=Array.from({length:i===2?2:i===3?0:1},(_,j)=>({xy:[[.37,.41],[.63,.41]],score:i===2?89:92,auto:true,notes:[]}))
  for(let j=0;j<faces.length;j++)for(const shape of ['square','vertical'])fs.writeFileSync(path.join(cache,id+'_'+j+'_'+shape+'.jpg'),bytes)
  if(!faces.length)fs.writeFileSync(path.join(cache,id+'_full.jpg'),bytes)
  records.push({id,file,stat,faces,hash:key(file+'hash'),date:i===6?'':i===5?'2022-07-19':'2022-0'+(i+1)+'-01',origin:i<5?'Camera':i===5?'Name':'Undated'})
 })
 save(path.join(old,'scan-index.json'),{root:root.toLowerCase(),files,records,duplicates:{},errors:{}})
 if(process.platform!=='win32')save(path.join(old,'scan-index.json'),{root,files,records,duplicates:{},errors:{}})
 save(path.join(old,'choices.json'),{source:root,choices:{},settings:{dates:'full'}})
 const folder=projectDir(root,home,legacy),opt={home,root,legacy,folder,noBrowser:true,threads:2}
 let u=await serve(opt)
 try{
  await u.ready;assert.equal(u.scan.jobs.length,0)
  const ok=await new Promise(resolve=>spawn(process.execPath,[path.join(__dirname,'review.mjs'),u.url],{stdio:'inherit'}).on('exit',resolve))
  assert.equal(ok,0)
 }finally{u.server.close()}
 u=await serve(opt)
 try{
  await u.ready;assert.equal(u.scan.jobs.length,0)
  const p=u.project();assert.equal(p.settings.music,'keepsake');assert.equal(p.settings.volume,75)
  assert.deepEqual(p.order,[0,3,5]);assert.equal(p.items[2].pick,1)
  assert.equal(p.info().items[1].pick,-1)
 }finally{u.server.close()}
 console.log('Browser controls, old project import, automatic advance, exclusions, render and reopening passed.')
 fs.rmSync(home,{recursive:true,force:true})
}
check().catch(e=>{console.error(e);process.exit(1)})
