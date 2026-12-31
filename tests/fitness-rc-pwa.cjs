const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
let count=0;const eq=(a,b)=>{assert.equal(a,b);count++},ok=x=>{assert.ok(x);count++};
const manifest=JSON.parse(fs.readFileSync('fitness.webmanifest','utf8'));
const src=fs.readFileSync('sw.js','utf8');
(async()=>{
for(const scope of ['https://example.test/','https://example.test/fitness/']){
 const events={},store=new Map(),base=new URL(scope),prefix='fitness-shell:'+base.pathname+':',old=prefix+'v1.0.1-release',unrelated='fitness-shell:/other/:v1';
 store.set(old,new Map());store.set(unrelated,new Map());let online=true,redirect=false,claimed=false,skipped=false,requests=[];
 const ctx=vm.createContext({URL,Response,caches:{open:async k=>{if(!store.has(k))store.set(k,new Map());const m=store.get(k);return {addAll:async urls=>{for(const u of urls)m.set(u,{ok:true,redirected:false,body:'cached '+u})},match:async req=>m.get(typeof req==='string'?req:req.url)}},keys:async()=>Array.from(store.keys()),delete:async k=>store.delete(k)},self:{registration:{scope},addEventListener:(k,fn)=>events[k]=fn,skipWaiting:async()=>{skipped=true},clients:{claim:async()=>{claimed=true}}},fetch:async req=>{const u=typeof req==='string'?req:req.url;requests.push(u);if(!online)throw Error('offline');return{ok:true,redirected:redirect,body:'network '+u}}});
 vm.runInContext(src,ctx);
 const lifetime=async n=>{let p;events[n]({waitUntil:x=>p=x});await p};
 const fetchEvent=async (url,mode='navigate',method='GET')=>{let p;events.fetch({request:{url,method,mode},respondWith:x=>p=x});return p===undefined?undefined:await p};
 await lifetime('install');ok(skipped);eq(store.get(prefix+'v1.0.2-release').size,4);
 await lifetime('activate');ok(claimed);ok(!store.has(old));ok(store.has(unrelated));
 eq(new URL(manifest.start_url,scope+'fitness.webmanifest').href,scope);
 eq(new URL(manifest.scope,scope+'fitness.webmanifest').href,scope);
 const onlineResult=await fetchEvent(scope);eq(onlineResult.body,'network '+scope);
 online=false;eq((await fetchEvent(scope)).body,'cached '+scope+'index.html');eq((await fetchEvent(scope+'Fitness.html')).body,'cached '+scope+'Fitness.html');eq((await fetchEvent(scope+'index.html')).body,'cached '+scope+'index.html');
 eq((await fetchEvent(scope+'icon.png','no-cors')).body,'cached '+scope+'icon.png');
 eq((await fetchEvent(scope+'fitness.webmanifest','cors')).body,'cached '+scope+'fitness.webmanifest');
 eq(await fetchEvent(scope+'anything-else'),undefined);eq(await fetchEvent('https://outside.test/'),undefined);eq(await fetchEvent(scope+'index.html','navigate','POST'),undefined);
 online=true;redirect=true;eq((await fetchEvent(scope)).body,'cached '+scope+'index.html');
}
const html=fs.readFileSync('index.html','utf8');eq(html,fs.readFileSync('Fitness.html','utf8'));ok(html.includes("key='fitness-local-v1'"));ok(html.includes("register('./sw.js'"));ok(!/https?:\/\/|sendBeacon\(|XMLHttpRequest\(|fetch\(/.test(html.replace('https://www.paypal.me/','')));ok(fs.existsSync('icon.png'));
console.log('PASS '+count+' simulated PWA offline, root/subpath, scope, cache and static privacy assertions');
})().catch(err=>{console.error(err);process.exit(1)});
