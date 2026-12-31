'use strict'
const fs=require('node:fs'),path=require('node:path')
const dll=path.join(__dirname,'growing_core.dll')
let native
if(process.platform==='win32' && fs.existsSync(dll)){
 try{
 const lib=require('koffi').load(dll)
 native={
  months:lib.func('int gu_months(int, int)'),
  path:lib.func('void gu_path(const double *rows, const int *offsets, int steps, _Out_ double *value, _Out_ int *link, _Out_ int *output)'),
  match:lib.func('int gu_match(const double *rows, const double *refs, int n, int count, int width, _Out_ double *scores, double threshold, double gap)')
 }
 const v=new Float64Array(128);v[0]=1
 const scores=new Float64Array(1),picks=new Int32Array([-1])
 native.path(new Float64Array(6),new Int32Array([0,1]),1,new Float64Array(1),new Int32Array(1),picks)
 if(picks[0]!==0||native.match(v,v,1,1,128,scores,.48,.08)!==0||scores[0]!==1)throw Error('Adapter self-check failed.')
 }catch(err){native=undefined;console.warn('Using the built-in calculation fallback.',err.message)}
}
const valid=d=>typeof d==='string'&&/^(19|20)\d\d-\d\d-\d\d$/.test(d)&&isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
function age(dob,day){
 if(!valid(dob)||!valid(day))return ''
 if(day<dob)return 'Before birth date'
 const [y,m,d]=day.split('-').map(Number),[a,b,c]=dob.split('-').map(Number)
 const n=native?native.months(a*10000+b*100+c,y*10000+m*100+d):
  12*(y-a)+m-b-Number(d<Math.min(c,new Date(Date.UTC(y,m,0)).getUTCDate()))
 const yr=Math.floor(n/12),mo=n%12
 return yr+' year'+(yr===1?'':'s')+' '+mo+' month'+(mo===1?'':'s')
}
function bucket(day,interval){
 if(!day)return ''
 if(interval==='month')return day.slice(0,7)
 if(interval==='quarter')return day.slice(0,4)+'-Q'+Math.ceil(+day.slice(5,7)/3)
 if(interval==='week')return String(Math.floor((Date.parse(day)/86400000+3)/7)).padStart(7,'0')
 return day
}
function timeline(items,interval){
 const slots=new Map()
 for(const [i,it] of items.entries()){
  const j=it.pick
  if(!it.day||j===-1||j==null&&(it.faces.length!==1||!it.faces[0].auto))continue
  const f=j===-2?it.manual:it.faces[j||0];if(!f)continue
  const key=interval==='all'?it.day+' '+it.file:bucket(it.day,interval)
  if(!slots.has(key))slots.set(key,[])
  slots.get(key).push({i,f,pin:it.pinned&&j!=null})
 }
 const groups=[]
 for(const key of [...slots.keys()].sort()){
  const rows=slots.get(key),pinned=rows.filter(r=>r.pin)
  if(pinned.length)for(const r of pinned.sort((a,b)=>items[a.i].day.localeCompare(items[b.i].day)))groups.push([r])
  else groups.push(rows.sort((a,b)=>b.f.score-a.f.score).slice(0,25))
 }
 if(!groups.length)return []
 const flat=groups.flat(),n=flat.length,offsets=new Int32Array(groups.length+1),vals=new Float64Array(n),prev=new Int32Array(n),picks=new Int32Array(groups.length)
 if(n>1e7)throw Error('Too many photos in one project.')
 groups.forEach((g,i)=>offsets[i+1]=offsets[i]+g.length)
 const data=new Float64Array(n*6)
 for(const [i,{f}] of flat.entries()){
  if(f.pose&&f.pose.length!==4)throw Error('Invalid pose. Use --rescan.')
  data.set([f.score,Number(!!f.pose),...(f.pose||[0,0,0,0])],i*6)
 }
 if(native)native.path(data,offsets,groups.length,vals,prev,picks)
 else{
  let winner
  for(let t=0;t<groups.length;t++){
   const start=offsets[t];winner=start
   for(let i=start;i<offsets[t+1];i++){
    vals[i]=flat[i].f.score;prev[i]=-1
    if(t)for(let j=offsets[t-1];j<start;j++){
     const a=flat[i].f.pose,b=flat[j].f.pose
     const cost=a&&b?Math.min(29,[35,23,31,16].reduce((s,w,k)=>s+w*Math.abs(a[k]-b[k]),0)):0
     const score=vals[j]-cost+flat[i].f.score
     if(prev[i]<0||score>=vals[i]){vals[i]=score;prev[i]=j}
    }
    if(vals[i]>vals[winner])winner=i
   }
  }
  for(let t=groups.length-1;t>=0;t--){picks[t]=winner;winner=prev[winner]}
 }
 return Array.from(picks,k=>flat[k].i)
}
function compare(rows,refs){
 const scores=new Float64Array(rows.length)
 if(!rows.length||!refs.length||refs.length>24||rows.length>100||[...rows,...refs].some(x=>x.length!==128||x.some(v=>!Number.isFinite(v))))throw Error('Invalid face vectors')
 let strong
 if(native){
  const pack=xs=>Float64Array.from(xs.flatMap(v=>Array.from(v)))
  strong=native.match(pack(rows),pack(refs),rows.length,refs.length,128,scores,.48,.08)>=0
 }else{
  rows.forEach((r,i)=>scores[i]=Math.max(...refs.map(b=>r.reduce((s,x,j)=>s+x*b[j],0))))
  const top=[...scores].sort((a,b)=>b-a)
  strong=top[0]>=.48&&top[0]-(top[1]??-2)>=.08
 }
 return {best:scores.indexOf(Math.max(...scores)),strong,scores:Array.from(scores,x=>+x.toFixed(4))}
}
module.exports={valid,age,bucket,timeline,compare,native}
