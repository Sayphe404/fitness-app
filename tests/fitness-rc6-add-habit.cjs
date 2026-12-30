const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let persisted=new Map(),notes=[],count=0,failWrite=false;const nodes=new Map();
class TestDate extends Date { constructor(...args){super(...(args.length?args:['2026-12-30T12:00:00']))} static now(){return +new TestDate()} }
const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){},getPropertyValue(){return ''}},addEventListener(){},classList:{add(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
function make(){const ctx=vm.createContext({Date:TestDate,localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>{if(failWrite)throw Error('Storage full');persisted.set(k,v)}},document:{getElementById:get,documentElement:{},hidden:false},window:{scrollTo(){},scrollY:0},console,alert:t=>notes.push(t),confirm:()=>true,clearTimeout(){},setTimeout(){},URL,Blob,Event:function(){}});vm.runInContext(src,ctx);return ctx}
let ctx=make();const e=c=>vm.runInContext(c,ctx),ok=x=>{assert.ok(x);count++},eq=(a,b)=>{assert.equal(a,b);count++};
const html=()=>get('app').innerHTML;
const fill=values=>Object.entries(values).forEach(([k,v])=>get(k).value=String(v));
(async()=>{
e('go("cat",2)');ok(html().includes('+ Add habit'));ok(html().includes('Daily check-in'));const original=e('JSON.stringify(data)');
e('go("habitNew",2)');ok(html().includes('New habit'));ok(html().includes('Habit'));ok(html().includes('Goal duration (days)'));ok(html().includes('Frequency'));ok(html().includes('>Save<'));ok(!html().includes('Saves automatically'));
fill({days:365,focusFrequency:6,focusTask:'Read'});e("$('app').oninput")({target:{id:'focusTask'}});eq(e('JSON.stringify(data)'),original);e('go("cat",2)');eq(e('JSON.stringify(data)'),original);
e('go("habitNew",2)');fill({days:365,focusFrequency:6,focusTask:''});await e('submitForm()');eq(e('JSON.stringify(data)'),original);eq(e('page'),'habitNew');fill({days:0,focusTask:'Read'});await e('submitForm()');eq(e('JSON.stringify(data)'),original);eq(e('page'),'habitNew');
fill({days:45,focusFrequency:2,focusTask:'Read'});failWrite=true;await e('submitForm()');eq(e('JSON.stringify(data)'),original);eq(e('page'),'habitNew');failWrite=false;
await e('submitForm()');eq(e('page'),'habit');eq(e('data.focusTask'),'Read');eq(e('data.days'),45);eq(e('focusFrequency()'),3);ok(html().includes('Edit habit'));ok(html().includes('Delete habit'));e('go("cat",2)');ok(html().includes('+ Add habit'));ok(html().includes('Read'));
e('go("habit",2);deleteHabit()');ok(html().includes('+ Add habit'));eq(e('focusFrequency()'),7);eq(e('data.days'),365);e('go("home");focusDay(true);go("cat",2)');ok(html().includes('+ Add habit'));eq(e('points()'),2);
e('go("habitNew",2)');ok(html().includes('Existing Focus check-ins will stay.'));fill({days:365,focusFrequency:6,focusTask:'Practice clarinet'});await e('submitForm()');eq(e('data.f[day()]'),true);eq(e('data.focusTask'),'Practice clarinet');eq(e('points()'),2);let saved=e('JSON.stringify(data)');ctx=make();eq(e('JSON.stringify(data)'),saved);ok(e('validBackup(data)'));e('go("cat",2)');ok(html().includes('+ Add habit'));ok(html().includes('Practice clarinet'));
console.log('PASS '+count+' Add habit visibility, creation, cancel, validation, failed storage, multi-habit add affordance, deletion and re-creation with preserved existing records assertions');
})().catch(err=>{console.error(err);process.exit(1)});
