'use strict'
const {fs,path,crypto,projectDir,norm}=require('./store')
const http=require('node:http'),os=require('node:os')
const {spawn,spawnSync}=require('node:child_process')
const {Scan}=require('./scan'),{Project}=require('./project'),{model,Recognizer}=require('./matching')
const {song,tracks,ffmpeg}=require('./movie')
const vision=path.join(__dirname,'../node_modules/@mediapipe/tasks-vision')
const windows=process.env.SystemRoot||'C:\\Windows'
const powershell=path.join(windows,'System32/WindowsPowerShell/v1.0/powershell.exe')
function chooseFolder(){
 const code="[Console]::OutputEncoding=New-Object Text.UTF8Encoding($false); Add-Type -AssemblyName System.Windows.Forms; $f=New-Object Windows.Forms.FolderBrowserDialog; $f.Description='Growing Up | Choose your photo folder including subfolders'; $f.ShowNewFolderButton=$false; if($f.ShowDialog() -eq 'OK'){[Console]::WriteLine($f.SelectedPath)}"
 const r=spawnSync(powershell,['-NoProfile','-STA','-Command',code],{encoding:'utf8'})
 if(r.status!==0)throw Error(r.stderr||'Pass your photo folder to Growing Up.')
 return r.stdout.trim()
}
function open(target){
 if(process.platform==='win32')spawn(path.join(windows,'explorer.exe'),[target],{stdio:'ignore',detached:true,windowsHide:true}).unref()
}
function selfTest(){
 require('sharp');require('heic-decode');require('bmp-js');require('exifr');try{require('onnxruntime-node')}catch(e){console.warn('Optional SFace recognition is unavailable.',e.message)}
 const core=require('./core')
 if(process.platform==='win32'&&!core.native)console.warn('Portable calculations enabled.')
 if(core.age('2024-02-29','2025-02-28')!=='1 year 0 months')throw Error('Core self-check failed.')
 const a=Array(128).fill(0);a[0]=1
 if(!core.compare([a],[a]).strong||core.timeline([{day:'2024-01-01',pick:null,faces:[{score:70,auto:true}]}],'month')[0]!==0)throw Error('Core comparison check failed.')
 for(const f of [path.join(vision,'vision_bundle.mjs'),path.join(vision,'wasm/vision_wasm_internal.wasm'),...tracks.map(song)])if(!fs.existsSync(f))throw Error('Missing '+f)
 const result=spawnSync(ffmpeg,['-hide_banner','-encoders'],{encoding:'utf8',windowsHide:true})
 if(!result.stdout?.includes('libx264')||!result.stdout.includes(' aac '))throw Error('Missing H.264 or AAC encoder.')
 console.log('Core, music, photo and video libraries ready.')
}
async function serve(opt){
 const {root,folder,home,legacy}=opt,base='/'+crypto.randomBytes(24).toString('hex')+'/'
 let p,url,host,detector
 const scan=new Scan({...opt,ensureDetector:async()=>{detector=await model(home,legacy)},complete:async rows=>{
  p=new Project({...opt,dupes:Object.keys(scan.duplicates).length,errors:Object.keys(scan.errors).length},rows)
  if(opt.auto){p.export();p.job.then(()=>{if(p.status.error)process.exitCode=1;server.close()})}
 }})
 const server=http.createServer(async(req,res)=>{
  function reply(result,type='application/json',status=200){
   const body=Buffer.isBuffer(result)?result:Buffer.from(JSON.stringify(result))
   res.writeHead(status,{'Content-Type':type,'Content-Length':body.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
   'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"})
   res.end(body)
  }
  try{
   const post=req.method==='POST'
   if(req.headers.host!==host||!req.url.startsWith(base)||post&&req.headers.origin!=='http://'+host||!post&&req.method!=='GET')return reply({},'application/json',403)
   const route=req.url.slice(base.length).split('?')[0]
   const asset=async(file,type)=>reply(await fs.promises.readFile(file),type)
   if(!post){
    if(route==='')return await asset(path.join(__dirname,p?'review.html':'scan.html'),'text/html; charset=utf-8')
    if(route==='scan/status')return reply(scan.progress)
    if(route==='detect.js')return await asset(path.join(__dirname,'detect.js'),'text/javascript')
    if(route==='vision.mjs')return await asset(path.join(vision,'vision_bundle.mjs'),'text/javascript')
    if(/^wasm\/vision_wasm[a-z_]*\.(js|wasm)$/.test(route))return await asset(path.join(vision,route),route.endsWith('.wasm')?'application/wasm':'text/javascript')
    if(route==='detector.task'&&detector)return await asset(detector,'application/octet-stream')
    if(!p)throw Error('Scan still in progress.')
    if(route==='state')return reply(p.info())
    if(route==='match-status')return reply(p.match.status)
    if(route==='status')return reply({...p.status,serverTime:Date.now()})
    if(route==='render-preview'){
     const jpeg=p.renderJob?.preview
     return jpeg?reply(jpeg,'image/jpeg'):reply({},'application/json',404)
    }
    if(route.startsWith('music/')){
     const file=song(route.slice(6)),size=fs.statSync(file).size
     const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/),start=range?+range[1]:0,end=range&&range[2]?Math.min(+range[2],size-1):size-1
     if(start>end){res.writeHead(416);res.end();return}
     res.writeHead(range?206:200,{'Content-Type':'audio/wav','Accept-Ranges':'bytes','Content-Length':end-start+1,...(range?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{})})
     return fs.createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
    }
    const d=/^dates\/(\d+)$/.exec(route)
    if(d)return reply({options:await p.datesFor(+d[1])})
    const m=/^photo\/(\d+)\/(original|full|-2|\d+)\/(square|vertical)$/.exec(route)
    if(m)return reply(await p.photo(+m[1],m[2],m[3]),'image/jpeg')
   }else{
    let parts=[],length=0
    for await(const part of req){length+=part.length;if(length>(route==='bulk'?4194304:196608))throw Error('Invalid request size');parts.push(part)}
    const o=JSON.parse(Buffer.concat(parts).toString('utf8')||'{}')
    if(route==='scan/next'){
     const item=await scan.next()
     if(!item){res.writeHead(204);return res.end()}
     res.setHeader('X-Index',String(item.i));return reply(item.data,'image/jpeg')
    }
    if(route==='scan/result'){await scan.submit(o.i,o.faces);return reply({})}
    if(!p)throw Error('Wait for the scan.')
    if(route==='bulk')return reply(p.bulk(o))
    if(route==='update')return reply(await p.update(o))
    if(route==='matching')return reply(p.match.action(o))
    if(route==='render')return reply(p.export())
    if(route==='open'){open(folder);return reply({})}
    if(route==='stop'){
     if(p.status.running||p.match.status.running)throw Error('Wait for the current job.')
     reply({});server.close();return
    }
   }
   reply({},'application/json',404)
  }catch(e){if(!res.headersSent)reply({error:e.message},'application/json',400);else res.destroy()}
 })
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
 host='127.0.0.1:'+server.address().port;url='http://'+host+base
 console.log('Keep the program open. Review locally at\n'+url)
 if(!opt.auto&&!opt.noBrowser)open(url)
 const ready=scan.prepare().then(()=>{if(opt.auto&&scan.jobs.length&&!opt.manual&&!opt.noBrowser)open(url)}).catch(e=>{
  console.error(e.message);scan.progress.error=e.message
  if(opt.auto){server.close();process.exitCode=1}
 })
 return {server,url,scan,ready,project:()=>p}
}
async function launch(){
 const argv=process.argv.slice(2),has=f=>argv.includes(f)
 if(has('--help'))return console.log('GrowingUp.exe [folder] [--manual] [--auto] [--threads N] [--rescan] [--check] [--check-match]')
 if(has('--self-test'))return selfTest()
 const home=path.resolve(process.env.LOCALAPPDATA||os.homedir(),'GrowingUp'),legacy=path.dirname(process.env.GU_PROGRAM||__filename)
 fs.mkdirSync(home,{recursive:true})
 if(has('--check')){selfTest();await model(home,legacy);console.log('Detector model available.');return}
 if(has('--check-match')){
  const engine=new Recognizer();await engine.init(home,legacy)
  await engine.embed(require('@napi-rs/canvas').createCanvas(280,280).toBuffer('image/png'));console.log('Recognition model OK.');return
 }
 const args=[...argv];let threads=Math.max(2,Math.min(4,Math.floor(os.availableParallelism()/2)))
 if(has('--threads')){const k=args.indexOf('--threads');threads=+args[k+1];args.splice(k,2)}
 if(!Number.isInteger(threads)||threads<1||threads>32)throw Error('Use 1 to 32 threads.')
 const name=args.find(v=>!v.startsWith('--'))||chooseFolder()
 if(!name)return
 const root=fs.realpathSync(name)
 if(!fs.statSync(root).isDirectory())throw Error('Choose a folder.')
 if([home,legacy].some(b=>['Projects','ProjectsMusic'].some(d=>(norm(root)+path.sep).startsWith(norm(path.join(b,d))+path.sep))))throw Error('Choose original photos outside the project folder.')
 const folder=projectDir(root,home,legacy)
 console.log('Project',folder)
 await serve({root,home,legacy,folder,threads,manual:has('--manual'),rescan:has('--rescan'),auto:has('--auto')})
}
if(require.main===module)launch().catch(e=>{console.error(e.message);process.exitCode=1})
module.exports={serve}
