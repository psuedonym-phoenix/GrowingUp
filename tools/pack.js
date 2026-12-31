// Append the program resources with absolute directory offsets. The Windows
// launcher reads them with System.IO.Compression.ZipFile on first use.
'use strict'
const path=require('node:path'),fs=require('node:fs'),zlib=require('node:zlib')
function pack(folder){
 require('./restore_music')()
 const src=path.resolve(__dirname,'..'),app=path.join(src,'app')
 const data=[fs.readFileSync(path.join(folder,'host.exe'))],central=[]
 const files=fs.readdirSync(app,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>{
  const file=path.join(f.parentPath,f.name)
  return [path.relative(src,file).replaceAll('\\','/'),file]
 }).sort()
 files.push(['app/LICENSE.txt',path.join(src,'LICENSE')],['app/THIRD_PARTY.md',path.join(src,'THIRD_PARTY.md')],['app/README.md',path.join(src,'README.md')])
 files.push(['package.json',path.join(src,'package.json')],['app/growing_core.dll',path.join(folder,'growing_core.dll')])
 let pos=data[0].length
 for(const [name,file] of files){
  const source=fs.readFileSync(file),deflated=zlib.deflateRawSync(source,{level:6}),key=Buffer.from(name)
  const local=Buffer.alloc(30),entry=Buffer.alloc(46)
  local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(8,8)
  local.writeUInt16LE(0x5d9f,12)
  local.writeUInt32LE(zlib.crc32(source),14);local.writeUInt32LE(deflated.length,18)
  local.writeUInt32LE(source.length,22);local.writeUInt16LE(key.length,26)
  entry.writeUInt32LE(0x02014b50);entry.writeUInt16LE(20,4);local.copy(entry,6,4)
  entry.writeUInt32LE(pos,42)
  data.push(local,key,deflated);central.push(entry,key);pos+=local.length+key.length+deflated.length
 }
 const dir=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50)
 end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(pos,16)
 fs.writeFileSync(path.join(folder,'GrowingUp.exe'),Buffer.concat([...data,dir,end]))
 console.log('Built GrowingUp.exe with '+files.length+' resources.')
}
pack(path.resolve(process.argv[2]||'out'))
