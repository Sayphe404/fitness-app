const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let persisted=new Map(),notes=[],confirmAnswer=true,blob,lastDownload,failWrite=false,count=0;
const nodes=new Map();
const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){},getPropertyValue(){return ''}},addEventListener(){},classList:{add(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
function makeCtx(){
 return vm.createContext({localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>{if(failWrite)throw Error('Storage full');persisted.set(k,v)}},document:{getElementById:get,documentElement:{},hidden:false,createElement:()=>({click(){lastDownload=this.download}})},window:{scrollTo(){},scrollY:0},console,alert:t=>notes.push(t),confirm:()=>confirmAnswer,clearTimeout(){},setTimeout(){},URL:{createObjectURL:b=>{blob=b;return 'blob:test'}},Blob,Event:function(){}});
}
let ctx=makeCtx();vm.runInContext(src,ctx);
const e=code=>vm.runInContext(code,ctx);
function eq(a,b){assert.equal(a,b);count++}
function ok(a){assert.ok(a);count++}
function near(a,b){ok(Math.abs(a-b)<1e-8)}
function set(id,value){get(id).value=String(value)}
const d=e('day()'),old=e("day(new Date(Date.now()-86400000))"),older=e("day(new Date(Date.now()-2*86400000))"),future=e("day(new Date(Date.now()+86400000))"),stale=e("day(new Date(Date.now()-8*86400000))");
function visit(page,i=0,date=d){e('go('+JSON.stringify(page)+','+i+','+JSON.stringify(date)+')');set('date',date);get('date').dataset.min=page==='focusEntry'?'2000-01-01':''}
function fill(values){for(const [id,value] of Object.entries(values))set(id,value)}
const submit=()=>e('submitForm()')
const countEx=()=>e('data.ex.length');
function reset(){e("data={start:day(),days:365,f:{},body:{},ex:[],lang:'en',status:0};go('home')");notes=[];confirmAnswer=true;failWrite=false;}

async function main(){
reset();e('newC=0');visit('edit',-1);let h=get('app').innerHTML;ok(h.includes('Rep scheme (optional)'));ok(h.includes('id="repScheme" type="text" value=""'));ok(h.includes('placeholder="e.g. 3 × 12"'));
fill({exname:'Bench',repScheme:'3 × 15',unit:'kg',a0:40,a1:60,a2:80,a3:100});get('off').checked=false;await submit();eq(e('data.ex[0].repScheme'),'3 × 15');ok(get('app').innerHTML.includes('Rep scheme: 3 × 15'));
visit('cat',0);ok(get('app').innerHTML.includes('3 × 15'));e('openQuickEntry(0)');set('date',d);ok(get('app').innerHTML.includes('Rep scheme: 3 × 15'));ok(!get('app').innerHTML.includes('id="repScheme"'));set('value',70);await submit();near(e('level(0)'),2.5);
visit('edit',0);fill({exname:'Bench',repScheme:'Pyramid: 12 / 10 / 8 / 6',unit:'kg',a0:40,a1:60,a2:80,a3:100});e("$('app').oninput")({target:{id:'repScheme'}});eq(e('data.ex[0].repScheme'),'Pyramid: 12 / 10 / 8 / 6');near(e('level(0)'),2.5);eq(e('data.ex[0].log[day()]'),70);
set('repScheme','<test & text>');e("$('app').oninput")({target:{id:'repScheme'}});visit('exercise',0);ok(get('app').innerHTML.includes('&lt;test &amp; text&gt;'));
const snap=e('JSON.stringify(data)');ctx=makeCtx();vm.runInContext(src,ctx);eq(e('JSON.stringify(data)'),snap);
visit('edit',0);fill({exname:'Bench',repScheme:'',unit:'kg',a0:40,a1:60,a2:80,a3:100});e("$('app').oninput")({target:{id:'repScheme'}});eq(e('data.ex[0].repScheme'),undefined);visit('cat',0);ok(!get('app').innerHTML.includes('class="repScheme"'));
e('newC=1');visit('edit',-1);ok(!get('app').innerHTML.includes('id="repScheme"'));fill({exname:'Run',unit:'min',a0Min:90,a0Sec:0,a1Min:75,a1Sec:0,a2Min:60,a2Sec:0,a3Min:45,a3Sec:0});await submit();eq(e('data.ex[1].repScheme'),undefined);
console.log('PASS '+count+' optional repetition-scheme assertions');
}
main().catch(e=>{console.error(e);process.exit(1)});
