// This script runs in classic Web Workers so the MediaPipe WASM loader can use
// importScripts. On systems without worker canvas support it runs in the page.
async function runScan(start){
 const {base,features}=start
 const {FaceLandmarker,FilesetResolver}=await import(base+'vision.mjs')
 const vision=await FilesetResolver.forVisionTasks(base+'wasm')
 const detector=await FaceLandmarker.createFromOptions(vision,{
  baseOptions:{modelAssetPath:base+'detector.task',delegate:'CPU'},
  runningMode:'IMAGE',numFaces:10,minFaceDetectionConfidence:.48,minFacePresenceConfidence:.5
 })
 const canvas=typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas')
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 async function post(route,data={}){
  const r=await fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(!r.ok)throw Error((await r.json()).error||'The scan stopped.')
  return r
 }
 try{
  for(;;){
   const res=await post('scan/next')
   if(res.status===204)break
   const im=await createImageBitmap(await res.blob()),w=im.width,h=im.height
   const boxes=[[0,0,w,h]],found=[]
   if(Math.max(w,h)>=750){let a=Math.round(w*.62),b=Math.round(h*.62);for(const x of [0,w-a])for(const y of [0,h-b])boxes.push([x,y,a,b])}
   for(const [x,y,a,b] of boxes){
    canvas.width=a;canvas.height=b;ctx.drawImage(im,x,y,a,b,0,0,a,b)
    const faces=detector.detect(canvas).faceLandmarks
    for(const mesh of faces){
     const pt=i=>[(x+mesh[i].x*a),(y+mesh[i].y*b)]
     const eye=(i,j)=>pt(i).map((v,k)=>(v+pt(j)[k])/2)
     const left=eye(33,133),right=eye(362,263),d=Math.hypot(left[0]-right[0],left[1]-right[1])
     const cx=(left[0]+right[0])/2,cy=(left[1]+right[1])/2
     if(d<10||found.some(f=>Math.hypot(f.cx-cx,f.cy-cy)<.52*Math.max(f.d,d)))continue
     if((x&&left[0]<x+d*.1)||(x+a<w&&right[0]>x+a-d*.1)||(y&&cy<y+d*.1)||(y+b<h&&cy>y+b-d*.1))continue
     found.push({cx,cy,d,xy:[left,right,...features.map(pt)].map(([u,v])=>[+(u/w).toFixed(7),+(v/h).toFixed(7)])})
    }
   }
   im.close()
   await post('scan/result',{i:Number(res.headers.get('X-Index')),faces:found.sort((a,b)=>a.cx-b.cx).map(v=>v.xy)})
  }
 }finally{detector.close()}
}
if(typeof document==='undefined')self.onmessage=e=>runScan(e.data).then(()=>self.postMessage({done:true})).catch(e=>self.postMessage({error:e.message||String(e)}))
