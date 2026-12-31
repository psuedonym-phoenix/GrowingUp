import assert from 'node:assert'
const base=process.argv[2], origin=new URL(base).origin
const html=await (await fetch(base)).text(), code=html.split('<script>')[1].split('</script>')[0]
class Stub{
 constructor(id){this.id=id;this.value='';this.children=[];this.open=false;this.style={};this.dataset={};this.classList={toggle(){}}}
 pause(){this.paused=true}
 play(){this.paused=false}
 append(...args){this.children.push(...args)}
 replaceChildren(...args){this.children=args}
 querySelectorAll(){return []}
 close(){this.open=false}
 showModal(){this.open=true}
 getBoundingClientRect(){return {left:0,top:0,width:800,height:800}}
}
const ids=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(v=>[v[1],new Stub(v[1])]))
const document={createElement:v=>new Stub(v),getElementById:i=>ids[i],querySelectorAll:()=>['interval','shape','pace','mode','dates','dob','music','volume'].map(o=>ids[o])}
ids.dates.type='select-one'
const run=new Function('document','fetch','assert','delay',code+`
return (async function test(){
 await delay()
 assert.equal($('grid').children.length,3); assert.equal($('dates').value,'full')
 assert.equal($('music').value,'off')
 $('music').value='keepsake'
 $('music').onchange();await delay()
 assert.equal(state.settings.music,'keepsake')
 await $('preview').onclick()
 assert.equal($('voice').src,'music/keepsake')
 assert.equal($('voice').paused,false)
 const audio=await fetch($('voice').src)
 assert.equal(audio.status,200)
 assert.equal((await audio.arrayBuffer()).byteLength>5e6,true)
 $('volume').value='75';$('volume').oninput();$('volume').onchange();await delay()
 assert.equal($('voice').volume,.75)
 assert.equal(state.settings.volume,75)
 assert.equal(checkedNodes.length,3)
 const check=checkedNodes[0][1]
 check.checked=true;check.onchange()
 assert.equal($('editor').open,false)
 assert.equal($('selectPage').indeterminate,true)
 $('search').value='202205';$('search').oninput()
 assert.equal(checkedNodes.length,1)
 $('selectPage').checked=true;$('selectPage').onchange()
 assert.equal(marked.size,2)
 assert.equal($('bulkCount').textContent,'2 checked · 1 elsewhere')
 await $('excludeMarked').onclick()
 assert.deepEqual(state.order,[1])
 assert.equal(marked.size,0)
 assert.equal($('undoBulk').hidden,false)
 await $('undoBulk').onclick()
 assert.deepEqual(state.order,[0,1,4])
 $('search').value='';$('search').oninput()
 $('tabs').children[1].onclick()
 $('grid').children[0].children[0].onclick()
 assert.equal($('pin').hidden,true)
 assert.equal($('save').hidden,true)
 await $('faces').children[1].onclick()
 assert.equal($('editor').open,false)
 assert.deepEqual(state.order,[0,1,2,4])
 assert.equal(state.items[2].pick,1)
 assert.equal(state.items[2].pinned,false)
 $('tabs').children[2].onclick()
 const guessed=$('grid').children.find(item=>item.className==='tile with-date')
 assert.equal(guessed.children[1].textContent,'Use 19 Jul 2022')
 assert.equal($('grid').children.filter(item=>item.className==='tile with-date').length,1)
 guessed.children[1].onclick()
 await delay()
 assert.equal(state.items[5].day,'2022-07-19')
 assert.equal(state.items[5].pinned,false)
 assert.equal($('editor').open,true)
 assert.equal(active.i,6)
 assert.equal($('datePanel').hidden,false)
 assert.ok($('dateOptions').children.length>=1)
 $('day').value='2022-06-21'
 $('save').onclick()
 await delay()
 assert.equal(state.items[6].day,'2022-06-21')
 $('tabs').children[3].onclick()
 $('grid').children[0].children[0].onclick()
 for(const clientX of [292,508])$('full').onclick({clientX,clientY:320})
 $('save').onclick()
 await delay()
 assert.equal(state.order.length,7)
 assert.deepEqual(state.items[3].manual,[[.365,.4],[.635,.4]])
 assert.equal((await fetch(thumb(state.items[3],-2))).status,200)
 $('tabs').children[0].onclick()
 $('grid').children[1].children[0].onclick()
 $('skip').onclick()
 await delay()
 for(const [id,value] of Object.entries({interval:'quarter',pace:'quick',mode:'fade',shape:'vertical',dates:'full'})){
    $(id).value=value; $(id).onchange();await delay()
 }
 assert.deepEqual(state.order,[0,3,5])
 assert.equal(state.settings.dates,'full')
 console.log('Review controls, dates, exclusion, group face and manual selection passed')
 await $('render').onclick()
 assert.equal($('voice').paused,true)
 assert.equal($('exportTitle').textContent,'Your video is ready',$('exportText').textContent)
 assert.equal($('renderPercent').textContent,'100%')
 assert.equal($('renderEta').textContent,'Done')
 assert.ok($('renderFrame').src.startsWith('render-preview?rev='))
 const preview=await fetch($('renderFrame').src)
 assert.equal(preview.status,200)
 assert.equal(preview.headers.get('content-type'),'image/jpeg')
 assert.equal(preview.headers.get('cache-control'),'no-store')
 const jpeg=new Uint8Array(await preview.arrayBuffer())
 assert.deepEqual(Array.from(jpeg.slice(0,2)),[255,216])
 assert.equal($('renderEncoded').textContent,$('renderCount').textContent.split(' / ')[1])
 console.log($('exportText').textContent)
})()`)
await run(document,(path,opt={})=>fetch(base+path,{...opt,headers:{...opt.headers,Origin:origin}}),assert,()=>new Promise(r=>setTimeout(r,300)))
