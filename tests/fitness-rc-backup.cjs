const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let persisted=new Map(),notes=[],count=0,confirmAnswer=true,failKey='';
const nodes=new Map();
const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){},getPropertyValue(){return ''}},addEventListener(){},classList:{add(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
const ctx=vm.createContext({localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>{if(k===failKey)throw Error('Storage full');persisted.set(k,v)}},document:{getElementById:get,documentElement:{},hidden:false},window:{scrollTo(){},scrollY:0},console,alert:t=>notes.push(t),confirm:()=>confirmAnswer,clearTimeout(){},setTimeout(){},URL,Blob,Event:function(){}});
vm.runInContext(src,ctx);
const e=c=>vm.runInContext(c,ctx);
const demoCtx=vm.createContext({document:{getElementById:()=>({})}});
vm.runInContext(fs.readFileSync('tests/demo-fixture.html','utf8').split('<script>')[1].split('</script>')[0]+';this.fixture=JSON.stringify(demo())',demoCtx);
const good=JSON.parse(demoCtx.fixture);
function eq(a,b){assert.equal(a,b);count++}
function ok(a){assert.ok(a);count++}
const restore=async x=>e('restore')({files:[{text:async()=>JSON.stringify(x)}]});
const valid=x=>{ctx.x=x;return e('validBackup(x)')};
(async()=>{
 ok(valid(good));await restore(good);eq(e('data.name'),'Demo Player');eq(e('data.ex.length'),5);eq(e('Object.keys(data.body).length'),13);eq(e('data.ex[3].c'),1);eq(e('formatDuration(data.ex[3].log[keys(data.ex[3].log).at(-1)])'),'29:15');
 const before=e('JSON.stringify(data)'),stored=persisted.get('fitness-local-v1');
 const bad=[
 x=>x.days=0,x=>x.days=36501,x=>x.days=1.5,x=>x.start='2026-02-31',x=>x.start='not-a-date',x=>x.f={'2026-02-31':true},x=>x.f={'2026-12-29':'false'},x=>x.body=[],x=>x.body={'2026-12-29':null},x=>x.body={'2026-12-29':{w:-1}},x=>x.body={'2026-12-29':{fat:101}},x=>x.body={'2026-12-29':{food:4}},x=>x.ex[0].a=[1,1,2,3],x=>x.ex[0].a=[1,2,1,3],x=>x.ex[0].a=[1,2,3],x=>x.ex[0].log={'2026-12-29':'100'},x=>x.ex[0].log={'2026-12-29':-1},x=>x.ex[0].name={},x=>x.ex[0].unit='',x=>x.ex[0].c=7,x=>x.pic='javascript:alert(1)',x=>x.focusPauses=[{from:'2026-12-29',to:'2026-12-28'}],x=>x.ex[0].repScheme='x'.repeat(161)];
 for(const mutate of bad){const x=structuredClone(good);mutate(x);const n=notes.length;eq(valid(x),false);await restore(x);eq(notes.length,n+1);eq(e('JSON.stringify(data)'),before);eq(persisted.get('fitness-local-v1'),stored)}
 const older={start:'2026-12-01',days:365,f:{},body:{},ex:[],lang:'de',status:0};ok(valid(older));
 confirmAnswer=false;await restore(older);eq(e('JSON.stringify(data)'),before);confirmAnswer=true;
 failKey='fitness-local-v1';await restore(older);eq(e('JSON.stringify(data)'),before);eq(persisted.get('fitness-local-v1'),stored);failKey='';
 await restore(older);eq(e("data.lang"),'en');eq(e('data.ex.length'),0);eq(persisted.get('fitness-local-v1-previous'),before);
 console.log('PASS '+count+' backup validation, no-data-loss, synthetic demo and legacy import assertions');
})().catch(err=>{console.error(err);process.exit(1)});
