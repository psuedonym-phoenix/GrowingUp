'use strict'
const sharp=require('sharp'),fs=require('node:fs/promises')
const {createCanvas,ImageData}=require('@napi-rs/canvas')
const features=[1,10,152,234,454,93,323,172,397,136,365,127,356,54,284,33,133,362,263,159,145,386,374,70,105,107,336,334,300,168,6,98,327,2,61,291,0,17,13,14,50,280,205,425]
const limit=x=>Math.max(0,Math.min(1,x))
async function image(file,side=1800){
 async function read(pipeline){
  const {data,info}=await pipeline.rotate().resize({width:side,height:side,fit:'inside',withoutEnlargement:true}).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  return {data,width:info.width,height:info.height}
 }
 try{return await read(sharp(file,{failOn:'error'}))}
 catch(e){
  let d
  if(/\.hei[cf]$/i.test(file)) d=await require('heic-decode')({buffer:await fs.readFile(file)})
  else if(/\.bmp$/i.test(file)){
   d=require('bmp-js').decode(await fs.readFile(file))
   const a=d.data;for(let i=0;i<a.length;i+=4){const b=a[i+1],g=a[i+2];a[i]=a[i+3];a[i+1]=g;a[i+2]=b;a[i+3]=255}
  }else throw e
  return read(sharp(Buffer.from(d.data),{raw:{width:d.width,height:d.height,channels:4}}))
 }
}
const jpeg=(im,side=1800)=>sharp(im.data,{raw:{width:im.width,height:im.height,channels:4}}).resize({width:side,height:side,fit:'inside',withoutEnlargement:true}).jpeg({quality:90}).toBuffer()
function basis(im,f){
 const p=f.xy.map(([x,y])=>[x*im.width,y*im.height])
 const [[a,b],[c,d]]=p,dx=c-a,dy=d-b,D=Math.hypot(dx,dy),x=(a+c)/2,y=(b+d)/2
 if(!(D>0))throw Error('Please mark the eyes again.')
 return {D,x,y,cos:dx/D,sin:dy/D,norm:p.map(([u,v])=>[((u-x)*dx+(v-y)*dy)/(D*D),((v-y)*dx-(u-x)*dy)/(D*D)])}
}
function source(im){
 if(!im.canvas){im.canvas=createCanvas(im.width,im.height);im.canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(im.data.buffer,im.data.byteOffset,im.data.length),im.width,im.height),0,0)}
 return im.canvas
}
function align(im,f,w,h,match=false){
 const {x,y,D,cos,sin,norm}=basis(im,f)
 const canvas=createCanvas(w,h),ctx=canvas.getContext('2d'),src=source(im)
 const tx=match?55.913:w/2,ty=match?51.599:h*(w<h?.425:.415),dist=match?35.237:w*(w<h?.314:.272)
 ctx.fillStyle='#293635';ctx.fillRect(0,0,w,h)
 const scale=dist/D
 ctx.translate(tx,ty);ctx.transform(cos*scale,-sin*scale,sin*scale,cos*scale,0,0);ctx.translate(-x,-y)
 ctx.imageSmoothingQuality='high'
 // Extend edge colours into missing background without repeating faces.
 const r=Math.ceil(2*Math.hypot(w,h)/scale),a=im.width,b=im.height
 if(x<r||y<r||a-x<r||b-y<r){
  ctx.globalAlpha=.76
  for(const [sx,sw,dx,dw] of [[0,1,-r,r],[0,a,0,a],[a-1,1,a,r]])
   for(const [sy,sh,dy,dh] of [[0,1,-r,r],[0,b,0,b],[b-1,1,b,r]])
    if(dx||dy)ctx.drawImage(src,sx,sy,sw,sh,dx,dy,dw,dh)
  ctx.globalAlpha=1
 }
 ctx.drawImage(src,0,0);ctx.resetTransform()
 return {canvas,norm,dist,tx,ty}
}
function measure(im,xy){
 const f={xy},b=basis(im,f),n=b.norm,idx=t=>n[2+features.indexOf(t)]
 const len=(a,c)=>Math.hypot(idx(a)[0]-idx(c)[0],idx(a)[1]-idx(c)[1])
 const [yaw,pitch]=idx(1),tilt=Math.abs(Math.atan2(b.sin,b.cos))
 const front=Math.exp(-((yaw/.31)**2+((pitch-.5)/.36)**2+(tilt/.66)**2))
 const eyes=limit((Math.min(len(159,145)/Math.max(.01,len(33,133)),len(386,374)/Math.max(.01,len(362,263)))-.09)/.18)
 const crop=align(im,f,224,224).canvas.getContext('2d').getImageData(52,60,120,101).data
 const gray=new Float32Array(12120)
 let avg=0,hard=0,v=0
 for(let j=0;j<gray.length;j++){const k=4*j;const g=gray[j]=.299*crop[k]+.587*crop[k+1]+.114*crop[k+2];avg+=g;hard+=+(g<12||g>248)}
 for(let y=1;y<100;y++)for(let x=1;x<119;x++){const i=y*120+x;v+=(4*gray[i]-gray[i-120]-gray[i+120]-gray[i-1]-gray[i+1])**2}
 const focus=limit(Math.log1p(v/(99*118*12))/3.4),light=limit(1-Math.abs(avg/12120-135)/137-1.5*hard/12120)
 const margin=limit(Math.min(b.x,b.y,im.width-b.x,im.height-b.y)/b.D/1.75)
 const score=Math.round(100*(.34*front+.20*focus+.13*eyes+.12*light+.13*limit(b.D/205)+.08*margin))
 const notes=[front<.4&&'Turned',focus<.3&&'Soft',eyes<.25&&'Check eyes',b.D<65&&'Small face',margin<.65&&'Tight crop'].filter(Boolean)
 return {xy,size:[im.width,im.height],pose:[yaw,pitch,len(13,14),len(61,291)],auto:Math.abs(yaw)<.53&&tilt<.96&&b.D>28&&score>=38,score,notes}
}
module.exports={image,jpeg,align,measure,features,basis}
