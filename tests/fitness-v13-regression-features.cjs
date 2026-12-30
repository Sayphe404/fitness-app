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
// Focus pauses: preserve explicit current-day answers, skip hidden days, resume the next day.
e('data.days=10; data.start='+JSON.stringify(older));
visit('focusEntry',2,older);e('focusDay(true)');
visit('focusEntry',2,old);e('focusDay(true)');
eq(e('points()'),4);near(e('level(2)'),1.6);
visit('profile');eq(e('setFocusVisible(false)'),true);eq(e('data.hideFocus'),true);eq(e('data.focusPauses.length'),1);eq(e('focusPausedOn(day())'),true);eq(e('points()'),4);
e('go("home")');ok(!get('app').innerHTML.includes('Did you stay on track today?'));ok(!get('app').innerHTML.includes('id=daily'));
visit('profile');ok(get('app').innerHTML.includes('Show Focus'));ok(!get('app').innerHTML.includes('Daily Focus reminder in the app'));
eq(e('setFocusVisible(true)'),true);eq(e('data.focusPauses.length'),0);eq(e('data.hideFocus'),false);eq(e('points()'),4);
e('go("home")');ok(get('app').innerHTML.includes('Did you stay on track today?'));
// Historical interval, from inclusive/to exclusive; no phantom loss.
e('data.focusPauses=[{from:'+JSON.stringify(old)+',to:'+JSON.stringify(d)+'}];data.f={['+JSON.stringify(older)+']:true};');
eq(e('focusPausedOn('+JSON.stringify(old)+')'),true);eq(e('focusPausedOn(day())'),false);eq(e('points()'),2);
eq(e('keys(focusTimeline()).length'),1);e('data.f['+JSON.stringify(old)+']=true');eq(e('points()'),4); // explicit pre-pause answer retained
// A multi-day disabled interval remains frozen. Today's explicit answer remains.
e('data.focusPauses=[{from:'+JSON.stringify(older)+'}];data.hideFocus=true;data.f={['+JSON.stringify(older)+']:true};');
eq(e('points()'),2);eq(e('data.hideFocus'),true);

visit('profile');e('setFocusVisible(true)');eq(e('data.focusPauses[0].to'),d);eq(e('points()'),2);visit('home');e('focusDay(true)');eq(e('points()'),4);
visit('profile');e('setFocusVisible(false)');eq(e('points()'),4); // answered before pausing this day
// Quick entry, individual progress, last reference, same-day update, return to list.
reset();e("data.ex=[{name:'Bench Press',unit:'kg',a:[40,60,80,100],off:false,c:0,log:{["+JSON.stringify(old)+"]:60}},{name:'Squat',unit:'kg',a:[60,80,100,120],off:false,c:0,log:{["+JSON.stringify(old)+"]:100}}]");
visit('cat',0);let home=get('app').innerHTML;ok(home.includes('Log Bench Press'));ok(home.includes('Level 2/4'));ok(home.includes('Level 3/4'));ok(home.includes('quickLog'));
e('openQuickEntry(0)');set('date',d);eq(e('quickEntry'),true);ok(get('app').innerHTML.includes('Last result:'));ok(get('app').innerHTML.includes('60 kg'));set('value',70);await submit();eq(e('page'),'cat');eq(e('i'),0);eq(e('quickEntry'),false);near(e('score(data.ex[0])'),2.5);
e('openQuickEntry(1)');set('date',d);set('value',90);await submit();eq(e('page'),'cat');near(e('level(0)'),2.5);eq(e('gainTrend(0)'),null);
e('openQuickEntry(0)');set('date',d);ok(get('app').innerHTML.includes('Edit entry'));set('value',75);await submit();eq(e('keys(data.ex[0].log).length'),2);near(e('level(0)'),2.625);
visit('exercise',0);ok(get('app').innerHTML.includes('exerciseDetailMeta'));
visit('entry',0,d);set('value',77);await submit();eq(e('page'),'exercise');eq(e('quickEntry'),false);
// Body weekly trend, sample-count guard, distinct fat and weight histories.
reset();
const ago=n=>e('day(new Date(Date.now()-'+n+'*86400000))');
const entries={};for(const [n,w,fat] of [[0,80,19],[2,81,20],[8,82,21],[12,83,22],[40,85,24],[100,88,25]])entries[ago(n)]={w,fat,food:0,amount:0};
e('data.body='+JSON.stringify(entries));
near(e('weightAverages().current'),80.5);near(e('weightAverages().previous'),82.5);eq(e('weightAverages().currentCount'),2);eq(e('weightAverages().previousCount'),2);
ok(e('overview().includes("Losing · -2.0 kg")'));ok(e('overview().includes("7-day avg · 80.5 kg")'));
eq(e('filteredDates(metric("w"),"30").length'),4);eq(e('filteredDates(metric("w"),"90").length'),5);eq(e('filteredDates(metric("w"),"all").length'),6);
visit('body');ok(get('app').innerHTML.includes('Weight'));ok(get('app').innerHTML.includes('Body fat'));ok(get('app').innerHTML.includes('30 days'));ok(get('app').innerHTML.includes('90 days'));ok(get('app').innerHTML.includes('All time'));ok(!get('app').innerHTML.includes('88 kg'));
e('selectRange("body","all")');ok(get('app').innerHTML.includes('88 kg'));e('selectBodyMetric("fat")');eq(e('bodyMetric'),'fat');ok(get('app').innerHTML.includes('Latest · 19 %'));ok(get('app').innerHTML.includes('25 %'));
e('selectRange("body","90")');eq(e('historyRange.body'),'90');ok(!get('app').innerHTML.includes('88 kg'));
e('data.body={['+JSON.stringify(d)+']:{w:80,fat:null,food:1,amount:2}}');ok(e('overview().includes("More data needed")'));
e('selectBodyMetric("fat")');ok(get('app').innerHTML.includes('No measurements yet'));ok(get('app').innerHTML.includes('Healthy'));
// Graph domain and chronological chart positions, no forced point spacing.
const dom=e('chartDomain([55,56.5],false)');ok(dom[1]-dom[0]>1.5*2);eq(e('chartDomain([20,30],true)[0]'),0);eq(e('chartDomain([20,30],true)[1]'),100);
const many=Array.from({length:200},(_,i)=>'d'+i);eq(e('chartSamples('+JSON.stringify(many)+').length'),120);eq(e('chartSamples('+JSON.stringify(many)+').at(-1)'),'d199');
e('data.body={};for(let n=0;n<40;n++){let d=new Date();d.setDate(d.getDate()-n);data.body[day(d)]={w:80+n/10,fat:20,food:0,amount:0}}');visit('body');e('selectRange("body","all")');ok(get('app').innerHTML.includes('40 entries'));ok(!get('app').innerHTML.includes('Scroll for older entries'));ok(get('app').innerHTML.includes('historyList scrollable'));ok(!get('app').innerHTML.includes('Show more'));
eq(e('displayPercent(0.2739)'),0.3);eq(e('displayPercent(99.98)'),99.9);eq(e('displayPercent(100)'),100);
// Verify stored data reload including optional Focus and exercises, no schema migration.
e('data.hideFocus=true;data.focusPauses=[{from:day()}];persist()');let snapshot=e('JSON.stringify(data)');ctx=makeCtx();vm.runInContext(src,ctx);eq(e('JSON.stringify(data)'),snapshot);
console.log('PASS '+count+' additional feature assertions');
}
main().catch(e=>{console.error(e);process.exit(1)});
