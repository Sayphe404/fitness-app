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
// Valid goals and standard invalid inputs.
visit('edit',-1);fill({exname:'Bench Press (5 reps)',unit:'kg',a0:40,a1:60,a2:80,a3:100});get('off').checked=false;await submit();eq(countEx(),1);eq(e('data.ex[0].name'),'Bench Press (5 reps)');eq(e('page'),'exercise');
visit('edit',-1);fill({exname:'Run 10 km',unit:'minutes',a0Min:90,a0Sec:0,a1Min:75,a1Sec:0,a2Min:60,a2Sec:0,a3Min:45,a3Sec:0});e('newC=1');await submit();eq(countEx(),2);eq(e('data.ex[1].c'),1);
for(const goals of [[40,60,60,100],[40,80,60,100],[-1,10,20,30],[10,'',30,40]]){visit('edit',-1);fill({exname:'Bad',unit:'kg',a0:goals[0],a1:goals[1],a2:goals[2],a3:goals[3]});let n=notes.length;await submit();eq(countEx(),2);eq(notes.length,n+1)}
// Dated results, history, editing same day, future and negative.
visit('entry',0,old);set('value',60);await submit();eq(e('data.ex[0].log['+JSON.stringify(old)+']'),60);eq(e('level(0)'),2);
visit('entry',0,d);set('value',75);await submit();near(e('level(0)'),2.75);eq(e('gainTrend(0)'),null);
visit('entry',0,d);set('value',55);await submit();eq(e('keys(data.ex[0].log).length'),2);near(e('level(0)'),1.75);eq(e('gainTrend(0)'),null);
for(const [date,value] of [[future,100],[d,-1],[d,'']]){visit('entry',0,date);set('value',value);let n=notes.length;await submit();eq(notes.length,n+1);eq(e('data.ex[0].log['+JSON.stringify(d)+']'),55)}
visit('entry',0,older);set('value',100);await submit();near(e('level(0)'),1.75);eq(e('gainTrend(0)'),null);eq(e('keys(data.ex[0].log).length'),3);
visit('entry',1,old);fill({valueMin:75,valueSec:0});await submit();eq(e('level(1)'),2);
visit('entry',1,d);fill({valueMin:55,valueSec:0});await submit();near(e('level(1)'),3+1/3);eq(e('gainTrend(1)'),null);
// Pause and resume preserve results; editing goals recalculates.
visit('edit',0);fill({exname:'Bench Press (5 reps)',unit:'kg',a0:40,a1:60,a2:80,a3:100});get('off').checked=true;await submit();eq(e('level(0)'),1);eq(e('keys(data.ex[0].log).length'),3);
visit('edit',0);get('off').checked=false;await submit();near(e('level(0)'),1.75);
visit('edit',0);fill({a0:30,a1:40,a2:50,a3:60});await submit();near(e('level(0)'),3.5);eq(e('keys(data.ex[0].log).length'),3);
visit('entry',0,d);confirmAnswer=false;e('eraseEntry()');eq(e('keys(data.ex[0].log).length'),3);
confirmAnswer=true;e('eraseEntry()');eq(e('keys(data.ex[0].log).length'),2);eq(e('level(0)'),4);
visit('exercise',0);confirmAnswer=false;e('deleteExercise()');eq(countEx(),2);confirmAnswer=true;e('deleteExercise()');eq(countEx(),1);
// Focus: past missing days, explicit yes/no, max and consistency.
reset();e('data.days=10;data.start='+JSON.stringify(older));
visit('focusEntry',2,older);e('focusDay(true)');eq(e('points()'),1); // Yesterday missing -1; today unanswered.
visit('focusEntry',2,old);e('focusDay(true)');eq(e('points()'),4);near(e('level(2)'),1.6);eq(e('percent(points())'),20);near(e('ringProgress(level(2))'),60);
visit('home');e('focusDay(false)');eq(e('points()'),3);e('focusDay(true)');eq(e('points()'),3); // Cannot answer twice from home.
visit('focusEntry',2,d);e('focusDay(true)');eq(e('points()'),6);
visit('focusEntry',2,d);e('eraseFocus()');eq(e('points()'),4);
visit('focusEntry',2,future);e('focusDay(true)');eq(e('points()'),4);
visit('habitEdit',2);set('days',1);await submit();eq(e('points()'),2);eq(e('level(2)'),4);
visit('habitEdit',2);set('days',0);let n=notes.length;await submit();eq(notes.length,n+1);eq(e('data.days'),1);
// Body and nutrition.
reset();visit('bodyEntry',0,old);fill({w:80,fat:20,food:1,amount:1});await submit();eq(e('data.body['+JSON.stringify(old)+'].w'),80);
visit('bodyEntry',0,d);fill({w:81,fat:19,food:3,amount:3});await submit();ok(e("overview().includes('More data needed')"));ok(e("nutritionTrend().includes('2/7 days logged')"));ok(e("!nutritionTrend().includes('Just right')"));eq(e('nutritionLight({food:3,amount:3})'),3);
visit('bodyEntry',0,stale);fill({w:79,fat:21,food:1,amount:2});await submit();ok(e("nutritionTrend().includes('2/7 days logged')"));eq(e('keys(data.body).length'),3);
visit('bodyEntry',0,d);fill({w:'',fat:'',food:2,amount:2});await submit();eq(e('data.body['+JSON.stringify(d)+'].w'),null);eq(e('keys(metric("w")).length'),2);
for(const vals of [{w:0,fat:'',food:0,amount:0},{w:-1,fat:'',food:0,amount:0},{w:'',fat:101,food:0,amount:0},{w:'',fat:-1,food:0,amount:0},{w:'',fat:'',food:0,amount:0}]){visit('bodyEntry',0,d);fill(vals);let m=notes.length;await submit();eq(notes.length,m+1)}
visit('bodyEntry',0,d);confirmAnswer=false;e('eraseBody()');eq(e('keys(data.body).length'),3);confirmAnswer=true;e('eraseBody()');eq(e('keys(data.body).length'),2);
// Backup: local roundtrip, cancellation, invalid JSON.
e("data.name='QA Test';data.status=5;persist();backup()");ok(lastDownload.startsWith('Fitness-'));const saved=await blob.text();ok(JSON.parse(saved).name==='QA Test');
e("data.name='Changed';persist()");confirmAnswer=false;await e('restore')({files:[{text:async()=>saved}]});eq(e('data.name'),'Changed');confirmAnswer=true;await e('restore')({files:[{text:async()=>saved}]});eq(e('data.name'),'QA Test');eq(e('keys(data.body).length'),2);
let m=notes.length;await e('restore')({files:[{text:async()=>'{bad'}]});eq(notes.length,m+1);eq(e('data.name'),'QA Test');
// Save and reload via actual localStorage key.
const before=e('JSON.stringify(data)');ctx=makeCtx();vm.runInContext(src,ctx);eq(e('JSON.stringify(data)'),before);
failWrite=true;eq(e('persist()'),false);failWrite=false;
// Document known limitations using benign fixtures; no production data touched.
const original=JSON.parse(saved);const bad={...original,days:0};await e('restore')({files:[{text:async()=>JSON.stringify(bad)}]});console.log('Edge case: backup with invalid zero Focus goal accepted:',e('data.days===0'));
console.log('PASS '+count+' assertions across standard workflows (mocked DOM/localStorage; production source unmodified).');
}
main().catch(e=>{console.error(e);process.exit(1)});
