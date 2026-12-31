'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib')
const root=path.resolve(__dirname,'..')
const expected={
 'lullaby':'f532f3f20d4adcb4700e8775813803fcb353f67aba63d1d82ec90f0173d89646',
 'starlight':'71edfab024e3864a9d7f8196e02af70a313d84253f4087d23481344d185adb49',
 'keepsake':'7ee4861e300ce4aed45e23238d2f67de0a66c8af9f411fb8aa142d062f6a456d',
 'wonder':'0831821de95e80b238a6d89a5aeea63154f918f0b206d8b3aff0fb158a202cea',
 'sunbeams':'00ca77f578fbf641a1e7b240cc8b3a9b421b98288419ab6164fa558a5031632a'
}
const digest=b=>crypto.createHash('sha256').update(b).digest('hex')
function restore(){
 const missing=new Map(Object.entries(expected).filter(([id,hash])=>{
  const file=path.join(root,'app/music',id+'.wav')
  if(!fs.existsSync(file))return true
  if(digest(fs.readFileSync(file))!==hash)throw Error('Unexpected music asset: '+id)
  return false
 }).map(([id,hash])=>['app/music/'+id+'.wav',hash]))
 if(!missing.size)return
 const zip=fs.readFileSync(path.join(root,'GrowingUp-GitHub.zip'))
 const end=zip.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]))
 if(end<0)throw Error('Invalid original source archive.')
 let pos=zip.readUInt32LE(end+16)
 for(let i=0;i<zip.readUInt16LE(end+10);i++){
  if(zip.readUInt32LE(pos)!==0x02014b50)throw Error('Invalid source archive directory.')
  const nameLength=zip.readUInt16LE(pos+28),name=zip.toString('utf8',pos+46,pos+46+nameLength)
  if(missing.has(name)){
   const offset=zip.readUInt32LE(pos+42),size=zip.readUInt32LE(pos+20),method=zip.readUInt16LE(pos+10)
   if(zip.readUInt32LE(offset)!==0x04034b50||size>12000000||![0,8].includes(method))throw Error('Invalid music entry.')
   const begin=offset+30+zip.readUInt16LE(offset+26)+zip.readUInt16LE(offset+28),raw=zip.subarray(begin,begin+size)
   const wav=method===0?raw:zlib.inflateRawSync(raw,{maxOutputLength:12000000})
   if(digest(wav)!==missing.get(name))throw Error('Music checksum mismatch: '+name)
   fs.writeFileSync(path.join(root,name),wav);missing.delete(name);console.log('Restored '+name)
  }
  pos+=46+nameLength+zip.readUInt16LE(pos+30)+zip.readUInt16LE(pos+32)
 }
 if(missing.size)throw Error('Missing audio assets: '+[...missing.keys()].join(', '))
}
if(require.main===module)restore()
module.exports=restore
