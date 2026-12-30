const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let persisted=new Map(),notes=[],count=0,failWrite=false,confirmAnswer=true,now='2026-12-30T12:00:00';const nodes=new Map();
class TestDate extends Date { constructor(...args){super(...(args.length?args:[now]))} static now(){return +new TestDate()} }
const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){},getPropertyValue(){return ''}},addEventListener(){},classList:{add(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
function make(){const ctx=vm.createContext({Date:TestDate,localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>{if(failWrite)throw Error('Storage full');persisted.set(k,v)}},document:{getElementById:get,documentElement:{},hidden:false},window:{scrollTo(){},scrollY:0},console,alert:t=>notes.push(t),confirm:()=>confirmAnswer,clearTimeout(){},setTimeout(){},URL,Blob,Event:function(){}});vm.runInContext(src,ctx);return ctx}
let ctx=make();const e=c=>vm.runInContext(c,ctx),ok=x=>{assert.ok(x);count++},eq=(a,b)=>{assert.equal(a,b);count++};
const html=()=>get('app').innerHTML,snap=()=>e('JSON.stringify(data)'),names=()=>e('allHabits().map(h=>habitName(h)).join("|")');
function fill(name,days,freq,off=false){get('focusTask').value=name;get('days').value=String(days);get('focusFrequency').value=String(freq-1);get('habitOff').checked=off}
async function add(name,days,freq,off=false){e('go("cat",2);go("habitNew",2)');fill(name,days,freq,off);await e('submitForm()')}
function edit(j,name,days,freq,off){e('go("cat",2);openHabit('+j+');go("habitEdit",2)');fill(name,days,freq,off);return e('autoSaveHabit()')}
(async()=>{
 // Upgrade legacy with actual history and an unrelated log: no migration loss.
 e('data.name="Test";data.focusTask="Clarinet";data.days=10;data.start="2026-12-28";data.f={"2026-12-28":true,"2026-12-29":true};data.ex=[{name:"Bench",c:0,unit:"kg",a:[20,40,60,80],log:{"2026-12-28":40}}];data.body={"2026-12-28":{w:80}};persist()');
 const legacyLevel=e('level(2)'),original=snap(),other=e('JSON.stringify([data.ex,data.body])');eq(legacyLevel,1.6);ok(e('validBackup(data)'));
 e('go("cat",2);go("habitNew",2)');fill('Paint',4,3);failWrite=true;await e('submitForm()');eq(snap(),original);failWrite=false;await e('submitForm()');
 eq(names(),'Clarinet|Paint');eq(e('data.habits[0].days'),4);eq(e('focusFrequency()'),3);eq(e('data.f["2026-12-28"]'),true);eq(e('points(day(),data)'),4);eq(e('points()'),0);eq(e('level(2)'),1.3);
 await add('Water',365,7,true);eq(names(),'Clarinet|Paint|Water');ok(e('data.habits[1].focusOff'));ok(e('focusPausedOn(day(),data.habits[1])'));eq(e('level(2)'),1.3);eq(e('activeHabits().length'),2);
 e('go("cat",2)');ok(html().includes('Reorder Clarinet'));ok(html().includes('Reorder Paint'));ok(html().includes('Paused'));ok(html().includes('+ Add habit'));
 e('go("home")');ok(html().includes('Clarinet'));ok(!html().includes('>Paint<'));ok(!html().includes('>Water<'));ok(html().includes('0/2 answered'));eq((html().match(/class=prompt/g)||[]).length,1);
 e('skipHabit()');ok(html().includes('Paint'));eq(e('data.f[day()]'),undefined);eq(e('data.habits[0].f[day()]'),undefined);e('skipHabit()');ok(html().includes('Clarinet'));
 e('focusDay(true,0)');eq(e('data.f[day()]'),true);ok(html().includes('Paint'));ok(html().includes('1/2 answered'));eq(e('pendingHabits().length'),1);e('focusDay(false,0)');eq(e('data.f[day()]'),true);
 const beforeFailed=snap();failWrite=true;e('focusDay(false,1)');eq(snap(),beforeFailed);failWrite=false;e('focusDay(false,1)');eq(e('data.habits[0].f[day()]'),false);ok(!html().includes('class=prompt'));ok(!html().includes('id=focusQuip'));eq(e('pendingHabits().length'),0);
 // Editing the second habit, frequency changes, per-habit historical answers, and date restrictions.
 ok(edit(1,'Paint daily',30,7,false));eq(e('data.days'),10);eq(e('data.habits[0].days'),30);eq(e('data.habits[0].focusTask'),'Paint daily');eq(e('focusFrequency()'),7);e('go("habit",2)');ok(html().includes('Paint daily'));ok(html().includes('<small>No</small>'));
 e('go("focusEntry",2,"2026-12-30")');get('date').value='2026-12-30';get('date').dataset.min='2026-12-30';e('focusDay(true)');eq(e('data.habits[0].f[day()]'),true);eq(e('data.f[day()]'),true);eq(e('page'),'habit');
 // Pause one, keep unpaused history unchanged. Global visibility must not reactivate individually paused habits.
 ok(edit(0,'Clarinet',10,7,true));eq(e('activeHabits().length'),1);eq(e('level(2)'),e('habitLevel(data.habits[0])'));e('go("cat",2)');e('setFocusVisible(false)');ok(e('allHabits().every(h=>focusPausedOn(day(),h))'));e('setFocusVisible(true)');ok(e('focusPausedOn(day(),data)'));ok(!e('focusPausedOn(day(),data.habits[0])'));ok(e('focusPausedOn(day(),data.habits[1])'));
 now='2027-01-03T12:00:00';eq(e('points(day(),data)'),6);eq(e('points(day(),data.habits[1])'),0);ok(edit(2,'Water',365,7,false));eq(e('activeHabits().length'),2);ok(!e('focusPausedOn(day(),data.habits[1])'));ok(e('focusPausedOn("2027-01-01",data.habits[1])'));e('go("home")');ok(!html().includes('Clarinet'));e('focusDay(true,2)');eq(e('data.habits[1].f[day()]'),true);
 // Sort retains associations and historical date boundaries; failure leaves the order intact.
 e('go("cat",2)');const beforeSort=snap();failWrite=true;eq(e('reorderExercises(2,[2,0,1])'),false);eq(snap(),beforeSort);failWrite=false;eq(e('reorderExercises(2,[2,0,1])'),true);eq(names(),'Water|Clarinet|Paint daily');eq(e('data.f[day()]'),true);eq(e('data.habits[0].f["2026-12-28"]'),true);ok(e('data.habits[0].focusOff'));ok(e('data.focusNewStart'));eq(e('JSON.stringify([data.ex,data.body])'),other);ok(e('validBackup(data)'));
 let saved=snap();ctx=make();eq(snap(),saved);eq(names(),'Water|Clarinet|Paint daily');ok(!e('validBackup({...data,habits:[{...data.habits[0],days:0}]})'));ok(!e('validBackup({...data,habits:[{...data.habits[0],focusOff:"yes"}]})'));ok(!e('validBackup({...data,habits:[{...data.habits[0],f:{"2026-01-01":"yes"}}]})'));
 // Deleting primary promotes next habit; cancelling and failing saves are safe. Last deletion restores neutral check-in.
 e('go("cat",2);openHabit(0)');saved=snap();confirmAnswer=false;eq(e('deleteHabit()'),false);eq(snap(),saved);confirmAnswer=true;failWrite=true;eq(e('deleteHabit()'),false);eq(snap(),saved);failWrite=false;eq(e('deleteHabit()'),true);eq(names(),'Clarinet|Paint daily');eq(e('data.f["2026-12-28"]'),true);ok(e('data.focusOff'));
 e('openHabit(1);deleteHabit()');eq(names(),'Clarinet');eq(e('activeHabits().length'),0);eq(e('level(2)'),1);e('go("home")');ok(!html().includes('class=prompt'));ok(html().includes('All habits paused'));e('go("cat",2);openHabit(0);deleteHabit()');eq(names(),'Daily check-in');eq(e('data.days'),365);eq(e('data.habits'),undefined);eq(e('JSON.stringify([data.ex,data.body])'),other);e('go("home")');ok(html().includes('Did you stay on track today?'));ok(e('validBackup(data)'));
 console.log('PASS '+count+' multi-habit migration, individual history, sequential skip/answer, pause/resume, aggregate levels, reorder, storage failures, validation, reload and deletion assertions');
})().catch(err=>{console.error(err);process.exit(1)});
