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
const exs=[{name:'Bench',c:0,a:[40,60,80,100],unit:'kg',log:{[old]:60},updated:123},{name:'Run',c:1,a:[90,75,60,45],unit:'min',log:{[old]:65}},{name:'Squat',c:0,a:[60,80,100,120],unit:'kg',log:{[d]:90}},{name:'Bike',c:1,a:[60,50,40,30],unit:'min',log:{[d]:50}},{name:'Row',c:0,a:[20,40,60,80],unit:'kg',log:{[older]:40}}];
e('data.ex='+JSON.stringify(exs));e('persist()');
visit('exercise',0);let h=get('app').innerHTML;ok(h.includes('exerciseHeader'));ok(h.includes('aria-label="Edit exercise"'));ok(h.indexOf('Bench')<h.indexOf('Edit exercise'));ok(!h.includes('Edit goals'));
visit('edit',0);h=get('app').innerHTML;ok(h.includes('Saves automatically'));ok(!h.includes('>Save</button>'));ok(h.includes('‹ Bench'));
fill({exname:'Bench revised',unit:'kg',a0:40,a1:60,a2:80,a3:100});get('off').checked=false;
e("$('app').oninput")({target:{id:'exname'}});eq(e('data.ex[0].name'),'Bench revised');eq(e('data.ex[0].log['+JSON.stringify(old)+']'),60);eq(e('data.ex[0].updated'),123);ok(get('editSaveStatus').textContent.includes('Saved'));eq(JSON.parse(persisted.get('fitness-local-v1')).ex[0].name,'Bench revised');
set('a1',90);e("$('app').oninput")({target:{id:'a1'}});eq(e('data.ex[0].a[1]'),60);eq(e('editDirty'),true);ok(get('editSaveStatus').textContent.includes('Not saved'));
confirmAnswer=false;e('go("exercise",0)');eq(e('page'),'edit');eq(e('data.ex[0].a[1]'),60);confirmAnswer=true;
set('a2',95);e("$('app').oninput")({target:{id:'a2'}});eq(e('data.ex[0].a[1]'),90);eq(e('data.ex[0].a[2]'),95);eq(e('editDirty'),false);
get('off').checked=true;await e("$('app').onchange")({target:{id:'off'}});eq(e('data.ex[0].off'),true);
e('go("exercise",0)');eq(e('page'),'exercise');ok(get('app').innerHTML.includes('Bench revised'));
visit('edit',0);fill({exname:'Not saved',unit:'kg',a0:40,a1:90,a2:95,a3:100});get('off').checked=true;failWrite=true;e("$('app').oninput")({target:{id:'exname'}});eq(e('data.ex[0].name'),'Bench revised');ok(get('editSaveStatus').textContent.includes('storage unavailable'));failWrite=false;confirmAnswer=true;e('go("exercise",0)');eq(e('data.ex[0].name'),'Not saved');eq(e('page'),'exercise');
visit('edit',1);fill({exname:'Run',unit:'min',a0Min:90,a0Sec:0,a1Min:75,a1Sec:0,a2Min:60,a2Sec:30,a3Min:45,a3Sec:0});get('off').checked=false;e("$('app').oninput")({target:{id:'a2Sec'}});near(e('data.ex[1].a[2]'),60.5);eq(e('data.ex[1].log['+JSON.stringify(old)+']'),65);e('go("exercise",1)');
e('newC=0');visit('edit',-1);ok(get('app').innerHTML.includes('>Save</button>'));ok(!get('app').innerHTML.includes('Saves automatically'));
visit('cat',0);h=get('app').innerHTML;eq((h.match(/class="reorderGrip"/g)||[]).length,3);ok(h.includes('Reorder Not saved'));ok(h.includes('Reorder Squat'));ok(!h.includes('Reorder Run'));const level=e('level(0)'),tr=e('gainTrend(0)'),all=e('JSON.stringify(data.ex.map(x=>x.log))');
e('historyRange["exercise:0"]="90";historyRange["exercise:2"]="all"');
eq(e('reorderExercises(0,[4,0,2])'),true);eq(e('data.ex.map(x=>x.name).join("|")'),'Row|Run|Not saved|Bike|Squat');eq(e('historyRange["exercise:2"]'),'90');eq(e('historyRange["exercise:4"]'),'all');near(e('level(0)'),level);eq(e('gainTrend(0)'),tr);eq(e('data.ex[2].log['+JSON.stringify(old)+']'),60);eq(e('data.ex[4].log[day()]'),90);
eq(e('reorderExercises(1,[3,1])'),true);eq(e('data.ex.map(x=>x.name).join("|")'),'Row|Bike|Not saved|Run|Squat');eq(e('data.ex[3].log['+JSON.stringify(old)+']'),65);
const snapshot=e('JSON.stringify(data.ex)');eq(e('reorderExercises(0,[0,0,4])'),false);eq(e('reorderExercises(0,[0,1,4])'),false);eq(e('reorderExercises(0,[0,4])'),false);eq(e('JSON.stringify(data.ex)'),snapshot);
failWrite=true;eq(e('reorderExercises(0,[4,2,0])'),false);eq(e('JSON.stringify(data.ex)'),snapshot);failWrite=false;
ctx=makeCtx();vm.runInContext(src,ctx);eq(e('JSON.stringify(data.ex)'),snapshot);visit('cat',0);h=get('app').innerHTML;ok(h.indexOf('Row')<h.indexOf('Not saved'));ok(h.indexOf('Not saved')<h.indexOf('Squat'));ok(h.includes('Log Squat'));
visit('cat',1);h=get('app').innerHTML;ok(h.indexOf('Bike')<h.indexOf('Run'));eq((h.match(/class="reorderGrip"/g)||[]).length,2);
e('data.ex=data.ex.filter(x=>x.name!=="Bike");go("cat",1)');ok(!get('app').innerHTML.includes('class="reorderGrip"'));ok(get('app').innerHTML.includes('Log Run'));
console.log('PASS '+count+' exercise autosave and order preservation assertions');
}
main().catch(e=>{console.error(e);process.exit(1)});
