// Reproduce the Linux-built preview using Node 24, GCC and GNU binutils.
// This is a restricted build helper for this exact numeric module only.
// Use the native rustc build on Windows for development and releases.
'use strict'
const path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process')
const base=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'out')
fs.mkdirSync(out,{recursive:true})
const read=name=>fs.readFileSync(path.join(base,name),'utf8')
const write=(name,s)=>fs.writeFileSync(path.join(out,name),s)
const run=(cmd,...args)=>execFileSync(cmd,args,{cwd:out,encoding:'utf8'})
function decl(s){
 const [name,t]=s.trim().split(': ')
 const type={'*const f64':'const double *','*mut f64':'double *','*const i32':'const int *','*mut i32':'int *',i32:'int ',f64:'double '}[t]
 if(!type)throw Error('Unknown type '+t)
 return type+name
}
function lower(code){
 return code.replaceAll('#[no_mangle]','')
  .replace(/pub (?:unsafe )?extern "C" fn (\w+)\(([^)]+)\)(?: -> (\w+))? \{/g,(_,name,args,result)=>(result==='i32'?'int ':'void ')+name+'('+args.split(',').map(decl).join(', ')+') {')
  .replace(/let (?:mut )?(\w+: \w+) = /g,(_,v)=>decl(v)+' = ')
  .replace(/\*(\w+)\.offset\(\(([^)]+)\) as isize\)/g,'$1[$2]')
  .replace(/\b(while|if) (.+) \{$/gm,'$1 ($2) {')
}
function compile(name,src){
 write(name+'.c',src)
 run('gcc','-O2','-Wall','-Wextra','-Werror','-ffreestanding','-fpie','-ffp-contract=off','-mabi=ms','-fshort-wchar','-mno-red-zone','-fno-ident','-fno-asynchronous-unwind-tables','-fno-stack-protector','-S',name+'.c','-o',name+'.s')
 const asm=fs.readFileSync(path.join(out,name+'.s'),'utf8').replace(/^\s*\.section\s+\.rodata.*$/gm,'\n.text')+'\n.data\n.balign 8\n.quad '+(name==='host'?'start':'gu_months')+'\n'
 write(name+'.s',asm)
 run('as','--64',name+'.s','-o',name+'.o')
 for(const line of run('readelf','-rW',name+'.o').split('\n')){
  if(line.includes('R_X86_64_')&&!/R_X86_64_(PLT32|64) /.test(line))throw Error(line)
 }
 run('objcopy','-O','pe-x86-64',name+'.o',name+'.obj')
}
const src=read('native/core.rs'),host=read('native/portable_host.c'),script=read('native/first_run.ps1')
const link=['-mi386pep','--no-insert-timestamp','--dynamicbase','--nxcompat','--subsystem','console:6.0','-s']
compile('core',lower(src))
write('core.def','LIBRARY growing_core.dll\nEXPORTS\n'+[...src.matchAll(/fn (gu_\w+)\(/g)].map(m=>m[1]).join('\n')+'\n')
run('ld',...link,'--shared','-e','0','core.obj','core.def','-o','growing_core.dll')
if(script.includes('"'))throw Error('Script must use single quotes')
write('setup.h','static const W first_run[]=L'+JSON.stringify(script)+';\n')
compile('host',host)
const apis=[...host.matchAll(/^extern .*?\b(\w+)\(/gm)].map(m=>m[1])
write('kernel32.def','LIBRARY KERNEL32.dll\nEXPORTS\n'+apis.join('\n')+'\n')
write('imports.s','.text\n'+apis.map(a=>'.global '+a+'\n'+a+':\n').join('')+'ret\n')
run('as','--64','imports.s','-o','imports.o')
run('objcopy','-O','pe-x86-64','imports.o','imports.obj')
run('ld',...link,'--shared','-e','0','imports.obj','kernel32.def','--out-implib','kernel32.lib','-o','imports.tmp')
run('ld',...link,'-e','start','host.obj','kernel32.lib','-o','host.exe')
console.log(run(process.execPath,path.join(base,'tools','pack.js'),out))
