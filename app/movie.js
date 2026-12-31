'use strict'
const {fs,path,same,stamp}=require('./store'),{image,align}=require('./photos'),{age}=require('./core')
const {createCanvas,ImageData}=require('@napi-rs/canvas'),{spawn}=require('node:child_process')
const {once}=require('node:events')
const tracks=['lullaby','starlight','keepsake','wonder','sunbeams']
const sizes={square:[1080,1080],vertical:[1080,1920]},pace={quick:[4,14],normal:[9,27],slow:[16,38]}
const ffmpeg=process.platform==='win32'?path.join(__dirname,'../node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'):'ffmpeg'
function song(id){
 if(!tracks.includes(id))throw Error('Unknown soundtrack.')
 return path.join(__dirname,'music',id+'.wav')
}
function frames(n,s){const [hold,fade]=pace[s.pace];return n?n*hold+(n-1)*(fade-1)+60:0}
function label(day,s){
 if(!s.dob&&s.dates==='off')return ''
 const [y,m,d]=day.split('-'),mo='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[+m-1]
 const elapsed=age(s.dob,day)
 return ((s.dob||s.dates==='month')?'':d+' ')+mo+' '+y+(elapsed&&elapsed!=='Before birth date'?'  ·  '+elapsed:'')
}
function caption(ctx,text,opacity){
 if(!text||opacity<.015)return
 const {width:w,height:h}=ctx.canvas,sz=Math.round(w*.034),pad=sz*.52
 ctx.save();ctx.globalAlpha=opacity;ctx.textAlign='right';ctx.textBaseline='middle'
 ctx.font=sz+'px "Segoe UI", Arial, sans-serif'
 const x=w*.96,y=h-w*.04,tw=Math.ceil(ctx.measureText(text).width)+2*pad,th=sz*2.12
 ctx.fillStyle='rgba(10,18,20,0.64)';ctx.beginPath()
 if(ctx.roundRect)ctx.roundRect(x-tw,y-th,tw,th,pad);else ctx.rect(x-tw,y-th,tw,th)
 ctx.fill();ctx.fillStyle='#fff';ctx.fillText(text,x-pad,y-th/2)
 ctx.restore()
}
async function portrait(root,it,s,w,h){
 const file=path.join(root,it.file)
 if(!same(it.stat,stamp(await fs.promises.stat(file,{bigint:true}))))throw Error('Photo changed. Reopen the folder before exporting. '+it.file)
 const input=await image(file,5000)
 const face=it.pick===-2?it.manual:it.faces[it.pick||0]
 const portrait=align(input,face,w,h)
 portrait.pose=face.pose;portrait.caption=label(it.day,s)
 return portrait
}
// Smooth radial basis displacement, limited to nearby facial landmarks. For
// large changes of pose and manual two-eye crops use a simple aligned fade.
function field(a,b,w,h){
 if(!a.pose||!b.pose||a.norm.length!==b.norm.length||Math.abs(a.pose[0]-b.pose[0])>.34)return
 const delta=a.norm.map(([x,y],i)=>[b.norm[i][0]-x,b.norm[i][1]-y])
 const drift=delta.map(([x,y])=>Math.hypot(x,y))
 if(Math.max(...drift)>.61||Math.max(...drift)<.004||drift.reduce((s,v)=>s+v,0)>.205*drift.length)return
 const mid=a.norm.map(([x,y],i)=>[x+delta[i][0]*.5,y+delta[i][1]*.5])
 const kernel=(x,y,[u,v])=>Math.exp(-((x-u)**2+(y-v)**2)/.12005)
 const mat=mid.map(([x,y],i)=>[...mid.map((p,j)=>kernel(x,y,p)+(i===j?.045:0)),...delta[i]])
 const n=mid.length
 for(let i=0;i<n;i++){
  let d=mat[i][i]
  for(let j=i;j<n+2;j++)mat[i][j]/=d
  for(let k=0;k<n;k++)if(k!==i){const u=mat[k][i];for(let j=i;j<n+2;j++)mat[k][j]-=u*mat[i][j]}
 }
 const X=new Float32Array(w*h),Y=new Float32Array(w*h)
 const r=16,nx=Math.ceil(w/r)+1,ny=Math.ceil(h/r)+1
 const grid=[]
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const x=i*r,y=j*r,u=(x-a.tx)/a.dist,v=(y-a.ty)/a.dist
  let dx=0,dy=0
  for(let k=0;k<n;k++){const p=kernel(u,v,mid[k]);dx+=p*mat[k][n];dy+=p*mat[k][n+1]}
  const taper=Math.max(0,Math.min(1,x/(w*.12),(w-x)/(w*.12),y/(h*.12),(h-y)/(h*.12)))*a.dist
  grid.push([dx,dy].map(v=>taper*Math.min(.36,Math.max(-.36,v))))
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x%r)/r,v=(y%r)/r,k=Math.floor(y/r)*nx+Math.floor(x/r)
  for(let q=0;q<2;q++)(q?Y:X)[y*w+x]=(1-v)*((1-u)*grid[k][q]+u*grid[k+1][q])+v*((1-u)*grid[k+nx][q]+u*grid[k+nx+1][q])
 }
 return {X,Y}
}
function mix(a,b,w,h,enabled){
 const f=enabled?field(a,b,w,h):null
 const out=createCanvas(w,h),ctx=out.getContext('2d')
 if(!f)return t=>{ctx.globalAlpha=1;ctx.drawImage(a.canvas,0,0);ctx.globalAlpha=t;ctx.drawImage(b.canvas,0,0);ctx.globalAlpha=1;return out}
 const A=a.canvas.getContext('2d').getImageData(0,0,w,h).data,B=b.canvas.getContext('2d').getImageData(0,0,w,h).data
 const pixels=new ImageData(w,h),D=pixels.data,row=w*4
 function bilinear(src,i,u,v){
  return (1-v)*(src[i]+u*(src[i+1*4]-src[i]))+v*(src[i+row]+u*(src[i+row+4]-src[i+row]))
 }
 return t=>{
  const inv=1-t
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=y*w+x,i=k*4,dx=f.X[k],dy=f.Y[k];D[i+3]=255
   if(Math.abs(dx)+Math.abs(dy)<.025){
    for(let c=0;c<3;c++)D[i+c]=inv*A[i+c]+t*B[i+c]
   }else{
    const ax=Math.max(0,Math.min(w-1.001,x-t*dx)),ay=Math.max(0,Math.min(h-1.001,y-t*dy))
    const bx=Math.max(0,Math.min(w-1.001,x+inv*dx)),by=Math.max(0,Math.min(h-1.001,y+inv*dy))
    const p=((ay|0)*w+(ax|0))*4,q=((by|0)*w+(bx|0))*4
    for(let c=0;c<3;c++)D[i+c]=inv*bilinear(A,p+c,ax%1,ay%1)+t*bilinear(B,q+c,bx%1,by%1)
   }
  }
  ctx.putImageData(pixels,0,0);return out
 }
}
function args(w,h,total,s,file){
 const duration=total/30,fadeIn=Math.min(2.5,duration*.24),fadeOut=Math.min(3.5,duration*.32)
 const a=['-hide_banner','-loglevel','error','-nostdin','-progress','pipe:1','-nostats','-f','rawvideo','-pix_fmt','rgba','-video_size',w+'x'+h,'-framerate','30','-i','pipe:0']
 if(s.music!=='off'){
  // Keep a single sample stream through every seam. Trim and envelope only
  // after looping. A 48 kHz output contains exactly 1600 samples per frame.
  a.push('-stream_loop','-1','-i',song(s.music),'-map','0:v:0','-map','1:a:0',
   '-af','aresample=48000,atrim=end_sample='+(1600*total)+',asetpts=N/SR/TB,volume='+(s.volume/100)+',afade=t=in:st=0:d='+fadeIn.toFixed(5)+':curve=hsin,afade=t=out:st='+(duration-fadeOut).toFixed(5)+':d='+fadeOut.toFixed(5)+':curve=hsin',
   '-c:a','aac','-b:a','192k','-ar','48000')
 }else a.push('-an')
 return [...a,'-c:v','libx264','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-t',duration.toFixed(7),'-movflags','+faststart',file]
}
async function render(root,folder,timeline,s,progress,size=sizes[s.shape],observe=()=>{}){
 if(timeline.length<2)throw Error('Choose at least two dated photos.')
 const [w,h]=size,[hold,fade]=pace[s.pace],total=frames(timeline.length,s)
 const end=path.join(folder,'Growing-up-'+new Date().toISOString().replace(/[:.]/g,'-')+'.mp4')
 const tmp=end.replace('.mp4','.part.mp4')
 let n=0,log='',failure,lastPreview=0,lastReport=0
 const report=detail=>observe({type:'progress',...detail})
 const stage=(name,j,next='')=>report({stage:name,photo:j+1,current:timeline[j].file,next})
 const previewScale=Math.min(1,440/Math.max(w,h))
 const preview=createCanvas(Math.max(1,Math.round(w*previewScale)),Math.max(1,Math.round(h*previewScale)))
 const previewCtx=preview.getContext('2d')
 const proc=spawn(ffmpeg,args(w,h,total,s,tmp),{stdio:['pipe','pipe','pipe'],windowsHide:true})
 proc.on('error',e=>failure=e);proc.stdin.on('error',e=>failure=e)
 const exited=new Promise(resolve=>proc.on('close',resolve))
 proc.stderr.on('data',b=>log=(log+b).slice(-2400))
 // FFmpeg reports real encoder progress, independently of submitted frames.
 let pending='',encoded=0,bytes=0
 proc.stdout.setEncoding('utf8')
 proc.stdout.on('data',chunk=>{
  pending+=chunk
  const lines=pending.split(/\r?\n/);pending=lines.pop()
  for(const line of lines){
   const [key,value]=line.split('='),number=Number(value)
   if(key==='frame'&&Number.isFinite(number))encoded=Math.max(encoded,number)
   if(key==='total_size'&&Number.isFinite(number))bytes=Math.max(bytes,number)
   if(key==='progress')report({encoded,bytes})
  }
 })
 const output=createCanvas(w,h),context=output.getContext('2d')
 async function write(canvas,text,amount,count=1){
  context.drawImage(canvas,0,0);caption(context,text,amount)
  const data=output.data()
  for(let i=0;i<count;i++){
   if(failure||proc.stdin.destroyed)throw failure||Error('Encoder stopped.')
   if(!proc.stdin.write(data))await once(proc.stdin,'drain')
   n++
   const now=Date.now()
   if(n===1||n===total||now-lastReport>=300){lastReport=now;report({generated:n});progress(Math.min(99,Math.floor(n*100/total)))}
   if(n===1||n===total||now-lastPreview>=850){
    lastPreview=now
    // Downsample the actual composed output, including date/age captions.
    previewCtx.drawImage(output,0,0,preview.width,preview.height)
    observe({type:'preview',jpeg:await preview.encode('jpeg',75)})
   }
  }
 }
 try{
  stage('Preparing photo',0)
  let a=await portrait(root,timeline[0],s,w,h)
  for(let j=1;j<timeline.length;j++){
   stage('Rendering portrait',j-1)
   await write(a.canvas,a.caption,1,hold+(j===1?30:0))
   stage('Preparing next photo',j-1,timeline[j].file)
   const b=await portrait(root,timeline[j],s,w,h)
   stage(s.mode==='morph'?'Calculating transition':'Preparing fade',j-1,timeline[j].file)
   const blend=mix(a,b,w,h,s.mode==='morph')
   stage('Rendering transition',j-1,timeline[j].file)
   for(let k=1;k<fade;k++){
    const u=k/fade,t=u*u*(3-2*u)
    await write(blend(t),t<.5?a.caption:b.caption,a.caption===b.caption?1:Math.min(1,Math.abs(t*2-1)*1.6))
   }
   a=b
  }
  stage('Rendering portrait',timeline.length-1)
  await write(a.canvas,a.caption,1,hold+30)
  report({stage:'Finishing MP4',generated:n})
  proc.stdin.end()
  if((await exited)!==0||n!==total)throw failure||Error('Could not finish video.')
  fs.renameSync(tmp,end);progress(100);return end
 }catch(e){
  proc.kill();await exited;fs.rmSync(tmp,{force:true});throw Error(log||e.message)
 }
}
module.exports={render,tracks,frames,pace,sizes,ffmpeg,song,args,label,field,mix}
