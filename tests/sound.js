'use strict'
const assert=require('node:assert/strict')
const {mkdtempSync,writeFileSync,readFileSync,existsSync}=require('node:fs'),os=require('node:os'),path=require('node:path')
const {spawnSync}=require('node:child_process')
const {args,ffmpeg,tracks,song}=require('../app/movie')
const out=process.argv[2]||mkdtempSync(path.join(os.tmpdir(),'growingup-sound-'))
for(const [i,id] of [...tracks,'off'].entries()){
 const sec=i===0?96:i===5?3:52
 const file=path.join(out,id+'.mp4')
 const a=args(80,80,sec*30,{music:id,volume:65},file)
 const result=spawnSync(ffmpeg,a,{input:Buffer.alloc(80*80*4*30*sec),timeout:75000})
 assert.equal(result.status,0,String(result.stderr))
 const probe=JSON.parse(spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_name,duration','-of','json',file]).stdout)
 assert.equal(probe.streams.length,i===5?1:2)
 for(const s of probe.streams)assert(Math.abs(s.duration-sec)<.03)
 if(i===5)continue
 const pcm=spawnSync(ffmpeg,['-v','error','-i',file,'-ac','1','-ar','16000','-f','s16le','-'],{maxBuffer:8e6}).stdout
 function rms(start,end){let v=0,n=0;for(let k=Math.floor(start*16000);k<Math.floor(end*16000);k++){v+=pcm.readInt16LE(k*2)**2;n++}return Math.sqrt(v/n)}
 const loud=rms(5,40),head=rms(0,.12),tail=rms(sec-.12,sec)
 const loop=(readFileSync(song(id)).length-44)/128000
 assert(head<loud*.025&&tail<loud*.025)
 for(let at=loop;at<sec-3;at+=loop)assert(rms(at-.25,at+.25)>loud*.08)
 console.log(id,loop,'seconds. AAC matches H.264 at',sec,'s. RMS start, middle, end',head,loud,tail)
}
console.log('Audio, repeat, fade, silent export and sync checks passed.')
