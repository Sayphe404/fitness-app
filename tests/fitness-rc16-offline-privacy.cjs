const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const files=['index.html','Fitness.html','fitness.webmanifest','icon.png'],root='https://example.test/fitness/',worker=fs.readFileSync('sw.js','utf8');
let count=0;const eq=(a,b)=>{assert.equal(a,b);count++},ok=x=>{assert.ok(x);count++};
const cache=new Map(),events={},network=[],attempted=[],stored=new Map(),isolated=new Map();let online=true,blob,alerts=[];
const response=u=>({ok:true,redirected:false,body:fs.readFileSync(new URL(u).pathname.split('/').pop()||'index.html')});
const c=vm.createContext({URL,Response,caches:{open:async k=>({addAll:async urls=>{for(const u of urls){network.push(u);cache.set(u,response(u))}},match:async q=>cache.get(typeof q==='string'?q:q.url)}),keys:async()=>[],delete:async()=>true},self:{registration:{scope:root},addEventListener:(k,fn)=>events[k]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}},fetch:async q=>{const u=typeof q==='string'?q:q.url;network.push(u);if(!online)throw Error('offline');return response(u)}});
vm.runInContext(worker,c);
async function life(name){let p;events[name]({waitUntil:x=>p=x});await p}
async function request(url){let p;events.fetch({request:{url,method:'GET',mode:'navigate'},respondWith:x=>p=x});return await p}
function run(html,memory){const nodes=new Map();const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){},getPropertyValue(){return ''}},addEventListener(){},classList:{add(){},remove(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
 const denied=(...v)=>{attempted.push(v);throw Error('Unexpected app network call')};
 const ctx=vm.createContext({localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)},document:{getElementById:get,documentElement:{},hidden:false,createElement:()=>({click(){}})},window:{scrollTo(){},scrollY:0},console,alert:t=>alerts.push(t),confirm:()=>true,clearTimeout(){},setTimeout(){},URL:{createObjectURL:b=>(blob=b,'blob:test')},Blob,Event:function(){},fetch:denied,XMLHttpRequest:denied,WebSocket:denied,EventSource:denied,navigator:{sendBeacon:denied}});
 vm.runInContext(html.split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0],ctx);
 const e=s=>vm.runInContext(s,ctx);const visit=(p,i=0)=>{e('go('+JSON.stringify(p)+','+i+')');get('date').value=e('day()')};
 const fill=x=>{for(const [k,v] of Object.entries(x))get(k).value=String(v)};
 return {e,get,visit,fill};
}
(async()=>{
 await life('install');await life('activate');eq(cache.size,4);ok(files.every(f=>cache.has(root+f)));ok(network.every(u=>files.some(f=>u===root+f)));
 const page=await request(root);eq(page.body.toString(),fs.readFileSync('index.html','utf8'));let a=run(page.body.toString(),stored);
 a.visit('profile');a.fill({name:'PRIVATE_TEST_NAME_8472'});a.get('app').oninput({target:{id:'name'}});a.e('newC=0');a.visit('edit',-1);a.fill({exname:'PRIVATE_TEST_LIFT_8472',unit:'kg',a0:40,a1:60,a2:80,a3:100});await a.e('submitForm()');
 online=false;const cached=await request(root);eq(cached.body.toString(),page.body.toString());a=run(cached.body.toString(),stored);eq(a.e('data.name'),'PRIVATE_TEST_NAME_8472');eq(a.e('data.ex[0].name'),'PRIVATE_TEST_LIFT_8472');
 a.visit('entry',0);a.fill({value:66.6});await a.e('submitForm()');a.visit('bodyEntry');a.fill({w:82.4,fat:18.5,food:1,amount:2});await a.e('submitForm()');a.visit('home');a.e('focusDay(true)');
 const snapshot=a.e('JSON.stringify(data)');ok(snapshot.includes('66.6'));ok(snapshot.includes('82.4'));ok(snapshot.includes('PRIVATE_TEST_NAME_8472'));
 // Cold reopen offline using cached bytes with the same origin; then reconnect.
 a=run((await request(root)).body.toString(),stored);eq(a.e('JSON.stringify(data)'),snapshot);
 online=true;a=run((await request(root)).body.toString(),stored);eq(a.e('JSON.stringify(data)'),snapshot);
 // An unrelated origin/device starts empty. Explicit local backup copies the profile.
 let b=run(page.body.toString(),isolated);eq(b.e('data.ex.length'),0);eq(b.e('data.name'),'Future Me');a.e('backup()');const backup=await blob.text();eq(backup,snapshot);await b.e('restore')({files:[{text:async()=>backup}]});eq(b.e('JSON.stringify(data)'),snapshot);eq(a.e('JSON.stringify(data)'),snapshot);
 // App records are not in any network URLs, cache entries, static bytes or outgoing APIs.
 eq(attempted.length,0);ok(network.every(u=>u===root||files.some(f=>u===root+f)));for(const v of cache.values())ok(!v.body.toString().includes('PRIVATE_TEST_'));
 eq(cache.size,4);eq(alerts.length,0);
 const src=page.body.toString();ok(!/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource)\s*\(/.test(src));ok(!/https?:\/\//.test(src.replace('https://www.paypal.me/','')));ok(src.includes('type:\'application/json\''));ok(src.includes('class="pauseIcon" aria-hidden="true"'));ok(src.includes('border-left:2px solid currentColor;border-right:2px solid currentColor'));
 console.log('PASS '+count+' actual cached shell, simulated offline entry/restart/reconnect, per-origin isolation, backup and zero app-network assertions');
})().catch(err=>{console.error(err);process.exit(1)});
