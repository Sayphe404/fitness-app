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
reset();
// Gains: compare same-sized windows on the individual normalized scale.
const exercise=(values,{c=0,a=[40,60,80,100],off=false,offset=0}={})=>({name:'Test',unit:c===1?'minutes':'kg',a,off,c,log:Object.fromEntries(values.map((v,j)=>[e('cutoff('+(values.length-j+offset)+')'),v]))});
const testTrend=(ex,expected,c=0)=>{e('data.ex='+JSON.stringify(ex));eq(e('gainTrend('+c+')'),expected)};
for(let n=0;n<4;n++)testTrend([exercise([40,50,60].slice(0,n))],null);
testTrend([exercise([60,60,80,60])],1); // a weaker last day, better recent average
testTrend([exercise([60,80,80,60])],0);
testTrend([exercise([80,80,70,60])],-1);
testTrend([exercise([100,50,50,70,70])],1); // 5 entries uses last four
testTrend([exercise([60,60,60,80,85,55])],1); // last below previous individual entry, still improving
testTrend([exercise([70,80,90,90,70,80])],0);
testTrend([exercise([80,85,90,50,60,65])],-1);
testTrend([exercise([65,65,65,60,55,67],{c:1,a:[90,75,60,45]})],1,1);
testTrend([exercise([55,55,55,60,65,67],{c:1,a:[90,75,60,45]})],-1,1);
testTrend([exercise([60,60,70,70]),exercise([100,100,90,90],{offset:3})],0);
testTrend([exercise([60,60,70,70]),exercise([100,100,80,80],{off:true}),exercise([100,40])],1);
testTrend([exercise([100,105,110,115]),exercise([120],{off:true})],1);eq(e('level(0)'),4);
testTrend([exercise([30,31,20,19])],-1);eq(e('level(0)'),1);
testTrend([exercise([60,60,70,70]),exercise([55,55,65,65],{c:1,a:[90,75,60,45]})],1);
testTrend([exercise([40,80,60])],null);ok(e('hint(0).includes("Building History")'));visit('cat',0);ok(!get('app').innerHTML.includes('How Gains work'));
testTrend([exercise([60,60,80,70])],1);ok(e('hint(0).includes("Making Gains")'));near(e('level(0)'),2.5);
testTrend([exercise([80,80,70,60])],-1);ok(e('hint(0).includes("Losing Gains")'));
testTrend([exercise([60,80,80,60])],0);ok(e('hint(0).includes("Maintaining Gains")'));
// Time input: existing decimals keep their value, levels and history.
reset();
for(const u of ['min','mins','minutes','minute','MIN','min.'])eq(e('durationMode('+JSON.stringify(u)+',1)'),true);
for(const u of ['m','meters','km','kg','seconds','reps'])eq(e('durationMode('+JSON.stringify(u)+',1)'),false);
eq(e('durationMode("minutes",0)'),false);
eq(e('formatDuration(56.5)'),'56:30');eq(e('formatDuration(1.05)'),'1:03');eq(e('formatDuration(125.25)'),'125:15');eq(e('formatDuration(59.999999)'),'60:00');
e('data.ex=[{name:"10K",unit:"minutes",c:1,a:[90,75,60,45],log:{[cutoff(2)]:56.5}}]');visit('cat',1);ok(get('app').innerHTML.includes('56:30 min'));
visit('exercise',0);ok(get('app').innerHTML.includes('90:00 / 75:00 / 60:00 / 45:00 min'));ok(get('app').innerHTML.includes('56:30 min'));ok(get('app').innerHTML.includes('Latest · 56:30'));
visit('entry',0,d);ok(get('app').innerHTML.includes('id="valueMin"'));ok(get('app').innerHTML.includes('id="valueSec"'));ok(get('app').innerHTML.includes('56:30 min'));
fill({valueMin:55,valueSec:30});await submit();near(e('data.ex[0].log[day()]'),55.5);near(e('level(1)'),3.3);
for(const [m,sec] of [[-1,0],[1,60],[1,-1],[1.5,0],['',''],['abc',5]]){
 visit('entry',0);fill({valueMin:m,valueSec:sec});const n=notes.length;await submit();eq(notes.length,n+1);near(e('data.ex[0].log[day()]'),55.5)
}
visit('entry',0);fill({valueMin:'',valueSec:30});await submit();near(e('data.ex[0].log[day()]'),.5);
visit('entry',0);fill({valueMin:60,valueSec:''});await submit();near(e('data.ex[0].log[day()]'),60);
e('data.ex[0].log[day()]=56.123456789');visit('entry',0);let [m,s]=e('durationParts(data.ex[0].log[day()])');fill({valueMin:m,valueSec:s});await submit();eq(e('data.ex[0].log[day()]'),56.123456789);
visit('edit',0);ok(get('app').innerHTML.includes('id="a0Min"'));fill({exname:'10K',unit:'minutes',a0Min:90,a0Sec:30,a1Min:75,a1Sec:15,a2Min:60,a2Sec:30,a3Min:45,a3Sec:15});await submit();near(e('data.ex[0].a[0]'),90.5);near(e('data.ex[0].a[3]'),45.25);eq(e('data.ex[0].log[day()]'),56.123456789);
e('newC=1');visit('edit',-1);fill({exname:'New Run',unit:'km',a0:2,a1:3,a2:4,a3:5});e('updateGoalFields()');eq(e('goalFormat'),false);set('unit','minutes');e('updateGoalFields()');eq(e('goalFormat'),true);ok(get('goalFields').innerHTML.includes('id="a0Min"'));ok(get('goalFields').innerHTML.includes('value="2"'));fill({a0Min:40,a0Sec:0,a1Min:35,a1Sec:0,a2Min:30,a2Sec:30,a3Min:25,a3Sec:0});await submit();eq(e('data.ex[1].c'),1);near(e('data.ex[1].a[2]'),30.5);
e('newC=0');visit('edit',-1);fill({exname:'Plank',unit:'minutes',a0:1,a1:2,a2:3,a3:4});await submit();eq(e('data.ex[2].c'),0);visit('entry',2);ok(get('app').innerHTML.includes('id="value"'));ok(!get('app').innerHTML.includes('id="valueMin"'));
// The daily task is optional and does not change the existing goal calculation.
reset();visit('habitEdit',2);ok(get('app').innerHTML.includes('Habit (optional)'));fill({days:10,focusTask:'Read 20 minutes'});await submit();eq(e('data.focusTask'),'Read 20 minutes');eq(e('data.days'),10);ok(get('app').innerHTML.includes('<h2>Read 20 minutes</h2>'));visit('home');ok(get('app').innerHTML.includes('Read 20 minutes'));eq(e('points()'),0);e('focusDay(true)');eq(e('points()'),2);ok(!get('app').innerHTML.includes('Habit:</b>'));
visit('habitEdit',2);ok(get('app').innerHTML.includes('Read 20 minutes'));fill({days:10,focusTask:'<Read & Write>'});await submit();ok(get('app').innerHTML.includes('&lt;Read &amp; Write&gt;'));eq(e('points()'),2);
let stored=e('JSON.stringify(data)');ctx=makeCtx();vm.runInContext(src,ctx);eq(e('JSON.stringify(data)'),stored);visit('habitEdit',2);fill({days:10,focusTask:''});await submit();eq(e('data.focusTask'),'');eq(e('points()'),2);ok(!get('app').innerHTML.includes('Habit:</b>'));
console.log('PASS '+count+' duration, focus goal and smoothed gains assertions');
}
main().catch(e=>{console.error(e);process.exit(1)});
