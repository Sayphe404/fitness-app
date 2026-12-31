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
reset();const expected=['—','On Fire','Couch Potato','Locked In','Running on Coffee','Gym Goblin','Leg Day Survivor','Main Character Energy','NPC Mode','Battery at 1%','Powered by Snacks','Touching Grass','Motivated','Pumped','Showing Up Anyway','Back on Track'];
eq(e('JSON.stringify(statusList())'),JSON.stringify(expected));ok(fs.readFileSync('index.html','utf8').includes('.profile #moodLabel{position:absolute;width:1px;height:1px'));ok(get('app').innerHTML.includes('aria-labelledby="moodLabel moodValue"'));ok(get('app').innerHTML.includes('<label id="moodLabel">Mood</label>'));eq(e('focusQuips.length'),19);ok(e('focusQuips.includes("Doomscrolling is not a concentration exercise.")'));ok(e('focusQuips.includes("Be honest. The pixels are judging you.")'));
for(let n=0;n<10;n++){e('data.status='+n+';delete data.moodVersion');eq(e('moodSelection()'),({5:1,6:2,7:3,8:4})[n]||0)}
for(let n=0;n<expected.length;n++){
 await e("$('app').onchange")({target:{id:'mood',value:String(n)}});
 eq(e('moodSelection()'),n);eq(e('data.moodVersion'),2);
 visit('home');ok(get('app').innerHTML.includes(expected[n]));
}
const snapshot=e('JSON.stringify(data)');ctx=makeCtx();vm.runInContext(src,ctx);eq(e('JSON.stringify(data)'),snapshot);eq(e('moodSelection()'),expected.length-1);
for(let n=0;n<19;n++){persisted.delete('fitness-focus-quip-v2');persisted.set('fitness-focus-quip-v1',String(e('previousQuipIndexes['+n+']')));e('quipIndex=null');eq(e('advanceQuip()'),e('focusQuips['+((n+1)%19)+']'))}
console.log('PASS '+count+' curated moods and quote migration assertions');
}
main().catch(e=>{console.error(e);process.exit(1)});
