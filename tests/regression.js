'use strict'
const assert=require('node:assert/strict')
const {fs,path,read,save,projectDir}=require('../app/store')
const {serve}=require('../app/main'),{age,compare,timeline}=require('../app/core')
const {features,align,image}=require('../app/photos'),{dates,options}=require('../app/dates')
const {createCanvas}=require('@napi-rs/canvas')
const os=require('node:os')
const home=fs.mkdtempSync(path.join(os.tmpdir(),'gu-audio-')),root=path.join(home,'example'),legacy=home
fs.mkdirSync(root)
function photo(n,name){
 const can=createCanvas(450,450),c=can.getContext('2d')
 c.fillStyle='#88a6a2';c.fillRect(0,0,450,450)
 c.fillStyle='#f9d3a0';c.beginPath();c.arc(225,217,151,0,Math.PI*2);c.fill()
 c.fillStyle='#1d5147'
 for(const x of [170,280]){c.beginPath();c.arc(x,185,11,0,Math.PI*2);c.fill()}
 c.lineWidth=7;c.strokeStyle='#964231';c.beginPath();c.arc(225,241,42,.42,2.78);c.stroke()
 c.fillText(String(n),20,24)
 fs.writeFileSync(path.join(root,name),can.toBuffer('image/jpeg',95))
}
const points=[[.38,.41],[.62,.41],...features.map(k=>({1:[.5,.53],61:[.43,.62],291:[.57,.62],33:[.32,.41],133:[.44,.41],362:[.56,.41],263:[.68,.41],159:[.38,.39],145:[.38,.43],386:[.62,.39],374:[.62,.43]}[k]||[.5,.54]))]
async function test(){
 assert.equal(age('2024-02-29','2025-02-28'),'1 year 0 months')
 assert.equal(age('2023-04-27','2026-12-26'),'3 years 7 months')
 assert.equal(age('2023-01-31','2023-02-28'),'0 years 1 month')
 assert.equal(age('2023-04-27','2023-04-26'),'Before birth date')
 const a=Array(128).fill(0);a[0]=1
 const b=Array(128).fill(0);b[1]=1
 assert.equal(compare([a,b],[a]).strong,true)
 assert.equal(compare([a,a],[a]).strong,false)
 const meta={exif:{DateTimeOriginal:'2018:02:01 22:22:22',CreateDate:'2018:02:02 09:07:00'},xmp:{CreateDate:'2021-08-10'},gps:{GPSDateStamp:'2019:04:01'}}
 assert.equal(options('2010-11-03/2020-11-14.jpg',meta).length,6)
 const names=['20200103.jpg','20200203.jpg','20200303.jpg']
 names.forEach((n,j)=>photo(j,n))
 fs.copyFileSync(path.join(root,names[0]),path.join(root,'copy.jpg'))
 const folder=projectDir(root,home,legacy)
 const opt={home,root,legacy,folder,threads:2,noBrowser:true,manual:true}
 let server=await serve(opt);await server.ready;let p=server.project()
 assert.equal(p.items.length,3);assert.equal(p.dupes,1)
 await p.update({i:0,day:'2020-01-03',pick:-2,pinned:false,manual:points.slice(0,2)})
 assert((await p.photo(0,'-2','square')).length>500)
 await p.update({settings:{...p.settings,volume:59,music:'starlight',dob:'2019-10-10'}})
 server.server.close()
 server=await serve(opt);await server.ready;assert.equal(server.scan.jobs.length,0)
 assert.equal(server.project().settings.music,'starlight');server.server.close()
 fs.unlinkSync(path.join(root,'copy.jpg'));photo(3,'20200403.jpg')
 server=await serve(opt);await server.ready;assert.equal(server.scan.jobs.length,1);server.server.close()
 // Test new-scan routes with fixture landmarks. Avoid any network model download.
 const scan=new (require('../app/scan').Scan)({...opt,manual:false,rescan:true,ensureDetector:async()=>{},complete:async rows=>{assert.equal(rows.length,4)}})
 await scan.prepare()
 for(;;){const job=await scan.next();if(!job)break;await scan.submit(job.i,job.i===1?[points,points]:[points])}
 assert(scan.progress.ready)
 server=await serve({...opt,manual:false});await server.ready;p=server.project()
 assert.equal(p.items[1].faces.length,2)
 const before=JSON.stringify(p.items[0].manual)
 p.bulk({ids:[0,1,2],exclude:true})
 assert.equal(p.info().items[0].pick,-1)
 assert.deepEqual(read(path.join(folder,'choices.json')).excluded.length,3)
 const snapshot=JSON.stringify(p.info())
 assert.throws(()=>p.bulk({ids:[0,500000],exclude:false}))
 assert.equal(JSON.stringify(p.info()),snapshot)
 p.bulk({ids:[0,1,2],exclude:false})
 assert.equal(JSON.stringify(p.items[0].manual),before)
 assert.equal(p.info().items[0].pick,-2)
 const api=async(route,body)=>{
  const res=await fetch(server.url+route,body?{method:'POST',headers:{Origin:new URL(server.url).origin},body:JSON.stringify(body)}:{})
  assert(res.ok);return res.json()
 }
 assert.equal((await fetch(server.url+'state')).status,200)
 assert.equal((await fetch(server.url+'update',{method:'POST'})).status,403)
 assert.equal((await fetch(server.url+'music/wonder',{headers:{Range:'bytes=800-1499'}})).status,206)
 let st=await api('update',{i:1,pick:1,pinned:false,day:''})
 assert.equal(st.items[1].pick,1);assert.equal(st.items[1].pinned,false)
 const choices=await api('dates/1')
 await api('update',{i:1,dateOnly:choices.options[0].day,source:choices.options[0].source})
 st=await api('update',{i:2,confirmGuess:p.items[2].date});assert.equal(st.items[1].pick,1)
 p.match.engine={embed:async()=>a}
 await api('matching',{action:'add',i:0,j:0})
 await api('matching',{action:'run'})
 while(p.match.status.running)await new Promise(r=>setTimeout(r,20))
 assert.equal(p.match.info().strong,3)
 await api('matching',{action:'toggle',enabled:true})
 assert.equal(p.effective[1].pick,1)
 await api('matching',{action:'clear'})
 assert.equal(p.match.info().available,0)
 await api('stop',{})
 console.log('PASS. Dates, selection, reference review, scans, exclusions, cache, HTTP and audio playback routes.')
 fs.rmSync(home,{recursive:true,force:true})
}
test().catch(e=>{console.error(e);process.exit(1)})
