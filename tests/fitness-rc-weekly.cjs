const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let persisted=new Map(),notes=[],count=0,failWrite=false;const nodes=new Map();
class TestDate extends Date { constructor(...args){super(...(args.length?args:['2026-12-30T12:00:00']))} static now(){return +new TestDate()} }
const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){},getPropertyValue(){return ''}},addEventListener(){},classList:{add(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
const ctx=vm.createContext({Date:TestDate,localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>{if(failWrite)throw Error('Storage full');persisted.set(k,v)}},document:{getElementById:get,documentElement:{},hidden:false},window:{scrollTo(){},scrollY:0},console,alert:t=>notes.push(t),confirm:()=>true,clearTimeout(){},setTimeout(){},URL,Blob,Event:function(){}});
vm.runInContext(src,ctx);
const e=c=>vm.runInContext(c,ctx);
const ok=x=>{assert.ok(x);count++},eq=(a,b)=>{assert.equal(a,b);count++},near=(a,b)=>{assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);count++};
const dates=(start,n)=>Array.from({length:n},(_,i)=>e(`shiftDay('${start}',${i})`));
const week=dates('2026-12-14',7),previous=dates('2026-12-07',7),next=dates('2026-12-21',7);
function set(f,history={},start='2026-12-07',changes={'2026-12-14':f},pauses=[]){ctx.fixture={start,days:365,f:history,body:{},ex:[],focusFrequencyHistory:changes,focusPauses:pauses};e('data=fixture')}
const successes=Object.fromEntries(previous.map(d=>[d,true]));
// Every full-week pattern, all frequencies 1–6. Never count the same week twice.
for(let f=1;f<=6;f++)for(let mask=0;mask<128;mask++){
 const ys=week.filter((_,i)=>mask&(1<<i));
 const answers=Object.fromEntries(week.map((d,i)=>[d,!!(mask&(1<<i))]));
 set(f,{...successes,...answers});
 near(e("points('2026-12-13')"),14);
 const earned=14*Math.min(ys.length,f)/f;
 near(e("points('2026-12-20')"),14+earned-(14-earned)/2);
 const timeline=e("focusTimeline('2026-12-20')");
 for(let j=0;j<6;j++)ok(timeline[week[j]]>=14-1e-8);
}
const all3=Object.fromEntries(week.map((d,i)=>[d,i===0||i===2||i===5]));
const all4={...all3,[week[6]]:true};
set(3,{...successes,...all3});const score3=e("points('2026-12-20')");
set(3,{...successes,...all4});near(e("points('2026-12-20')"),score3);near(e("points('2026-12-27')"),score3-7);
set(3,{...successes,...all3,...Object.fromEntries(next.map((d,i)=>[d,i===1||i===4||i===6]))});near(e("points('2026-12-27')"),42);
// Active week: no daily penalty before closure, even No or missed.
set(3,{...successes,...all3,[next[0]]:true,[next[1]]:false,[next[2]]:true,[next[3]]:false});near(e("points('2026-12-24')"),36);near(e("points('2026-12-26')"),28+14*2/3);
set(3,{...successes,...all3},'2026-12-07',{'2026-12-14':3});
near(e("points('2026-12-16')"),20); // fulfilled elapsed Mon–Wed
// Frequency 1: a single weekly success earns all 7 days, no bonus.
set(1,{...successes,[week[0]]:true});near(e("points('2026-12-20')"),28);
set(1,{...successes,[week[0]]:true,[week[1]]:true,[week[6]]:true});near(e("points('2026-12-20')"),28);
// 7/week migration: no historical difference, daily No still costs half a day.
set(7,{[previous[0]]:true,[previous[1]]:true,[previous[2]]:false},'2026-12-07',{});near(e("points('2026-12-09')"),3);eq(e('focusFrequency()'),7);
set(3,{...successes,...all3});const old=e("points('2026-12-29')");e('setFocusFrequency(1)');near(e("points('2026-12-29')"),old);eq(e('focusFrequency()'),1);eq(e("focusFrequency('2026-12-29')"),3);e('setFocusFrequency(3)');eq(e('focusFrequency()'),3);ok(!e("data.focusFrequencyHistory['2026-12-30']"));
// First partial week and paused days: target prorated, credit limited to active days.
set(3,{'2026-12-16':true,'2026-12-18':true,'2026-12-20':true},'2026-12-16',{'2026-12-16':3});near(e("points('2026-12-20')"),10);
set(3,{...successes,[week[0]]:true,[week[2]]:true},'2026-12-07',{'2026-12-14':3},[{from:'2026-12-18',to:'2026-12-21'}]);near(e("points('2026-12-20')"),22);
set(3,{...successes},'2026-12-07',{'2026-12-14':3},[{from:'2026-12-14',to:'2026-12-21'}]);near(e("points('2026-12-20')"),14);
// The default daily setting now shows the same compact weekly counter.
set(7,{'2026-12-28':true,'2026-12-29':true},'2026-12-07',{});eq(e('weeklyFocusStatus().target'),7);eq(e('weeklyFocusStatus().done'),2);e("go('home')");ok(get('app').innerHTML.includes('2/7 this week'));ok(get('app').innerHTML.includes('% of goal'));
// Current progress display, question, validation, save, hidden/history.
set(3,{...successes,'2026-12-28':true,'2026-12-29':true},'2026-12-07',{'2026-12-14':3});
eq(e('weeklyFocusStatus().done'),2);eq(e('weeklyFocusStatus().target'),3);
e("data.focusTask='Practice clarinet';go('home')");ok(get('app').innerHTML.includes('Did you stick to your habit today?'));ok(get('app').innerHTML.includes('2/3 this week'));
e('focusDay(true)');eq(e('weeklyFocusStatus().done'),3);ok(!get('app').innerHTML.includes('Did you stick to your habit today?'));ok(get('app').innerHTML.includes('3/3 this week'));
e("go('habitEdit',2)");ok(get('app').innerHTML.includes('Habit (optional)'));ok(get('app').innerHTML.includes('Frequency'));ok(get('app').innerHTML.includes('3 times per week'));
get('days').value='365';get('focusTask').value='Read';get('focusFrequency').value='0';
(async()=>{await e('submitForm()');eq(e('focusFrequency()'),1);eq(e('data.focusTask'),'Read');ok(e('validBackup(data)'));ctx.invalid=JSON.parse(e('JSON.stringify(data)'));ctx.invalid.focusFrequencyHistory={'2026-12-30':0};eq(e('validBackup(invalid)'),false);
 const before=e('JSON.stringify(data)');get('days').value='10';get('focusTask').value='Test';get('focusFrequency').value='3';failWrite=true;await e('submitForm()');eq(e('JSON.stringify(data)'),before);failWrite=false;
 e("go('profile')");ok(get('app').innerHTML.includes('Consistency beats intensity.'));ok(get('app').innerHTML.includes('Extra sessions'));
 console.log('PASS '+count+' weekly Focus frequency, all 768 full-week patterns, migration, rest days, no bonus, pause, backup and UI assertions');
})().catch(err=>{console.error(err);process.exit(1)});
