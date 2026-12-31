'use strict'
const {valid}=require('./core')
const fs=require('node:fs/promises'),path=require('node:path')
const pattern=/(?<!\d)((?:19|20)\d\d)[-_.: /]?([01]\d)[-_.: /]?([0-3]\d)(?!\d)/g
const local=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
function options(name,meta,st){
 const out=[]
 function add(source,v){
  if(v==null)return
  const s=v instanceof Date?local(v):Buffer.isBuffer(v)?v.toString('utf8'):String(v)
  for(const m of s.matchAll(pattern)){
   const day=m.slice(1).join('-')
   if(valid(day)&&!out.some(x=>x.source===source&&x.day===day))out.push({source,day})
  }
 }
 for(const block of [meta.exif,meta.ifd0,meta]){
  add('Date captured · EXIF',block?.DateTimeOriginal);add('Date digitised · EXIF',block?.CreateDate??block?.DateTimeDigitized)
  add('Date modified · EXIF',block?.ModifyDate??block?.DateTime)
 }
 add('GPS date · UTC',meta.gps?.GPSDateStamp)
 add('Date created · IPTC',meta.iptc?.DateCreated);add('Date digitised · IPTC',meta.iptc?.DigitalCreationDate)
 const labels={DateTimeOriginal:'Date captured',DateTimeDigitized:'Date digitised',CreateDate:'Date created',DateCreated:'Content created',ModifyDate:'Date modified',MetadataDate:'Metadata updated'}
 const raw=JSON.stringify(meta.xmp||{})
 for(const m of raw.matchAll(/(?:^|["\s<:])(DateTimeOriginal|DateTimeDigitized|CreateDate|DateCreated|ModifyDate|MetadataDate)[^0-9]{1,14}(\d[\d:./ -]{7,9})/g))add(labels[m[1]]+' · XMP',m[2])
 for(const [i,part] of name.split('/').reverse().entries())add(i?'Folder name':'Filename',part)
 if(st){if(st.birthtimeMs>0)add('Date created · file',st.birthtime);add('Date modified · file',st.mtime)}
 return out
}
async function dates(file,name,full=false){
 let meta={}
 try{meta=await require('exifr').parse(file,{mergeOutput:false,reviveValues:false,translateValues:false,exif:true,ifd0:true,gps:full,xmp:full,iptc:full})||{}}catch{}
 const opts=options(name,meta,full?await fs.stat(file):null)
 if(full)return opts
 for(const [label,origin] of [['Date captured · EXIF','Camera'],['Date digitised · EXIF','Digitised'],['Filename','Name'],['Folder name','Name']]){
  const o=opts.find(x=>x.source===label);if(o)return {date:o.day,origin}
 }
 return {date:'',origin:'Undated'}
}
module.exports={dates,options,local}
