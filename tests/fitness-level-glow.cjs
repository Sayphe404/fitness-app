const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let persisted=new Map(),count=0,fail=false,now=Date.now(),haptics=0,timers=[],expired=[];
const nodes=new Map();
const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){}},addEventListener(){},classList:{add(){},remove(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
class FakeDate extends Date{static now(){return now}}
const ctx=vm.createContext({Date:FakeDate,localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('Storage full');persisted.set(k,v)}},document:{getElementById:get,documentElement:{},hidden:false,querySelectorAll:()=>expired},window:{scrollTo(){},scrollY:0},console,alert(){},confirm:()=>true,clearTimeout(){},setTimeout:(fn,delay)=>timers.push([fn,delay]),navigator:{vibrate(){haptics++}},URL,Blob,Event:function(){}});
vm.runInContext(src,ctx);const e=x=>vm.runInContext(x,ctx),eq=(a,b)=>{assert.equal(a,b);count++},ok=x=>{assert.ok(x);count++},html=()=>get('app').innerHTML;
function seed(a,b,c=0){
 e('data={name:"Tester",start:day(),days:365,f:{},body:{},ex:[{c:'+c+',name:"A",unit:"kg",a:[40,60,80,100],log:{[day()]:'+a+'}},{c:'+c+',name:"B",unit:"kg",a:[40,60,80,100],log:{[day()]:'+b+'}}]};go("cat",'+c+')');haptics=0
}
async function log(j,v,quick=true){e(quick?'openQuickEntry('+j+')':'go("entry",'+j+')');get('date').value=e('day()');get('value').value=String(v);await e('submitForm()')}
const nGlows=()=>Array.from(html().matchAll(/data-level-glow="/g)).length;
(async()=>{
 // Individual up, category unchanged. The effect exists only on the list visit.
 seed(75,50);await log(0,82);eq(e('data.ex[0].levelGlow'),undefined);eq(e('data.categoryGlows'),undefined);eq(nGlows(),1);ok(html().includes('data-level-item="exercise:0" data-level-glow'));ok(!html().includes('data-level-item="exercise:1" data-level-glow'));eq(haptics,1);
 eq((html().match(/class="milestoneTrack"/g)||[]).length,1);eq((html().match(/pathLength="1000"/g)||[]).length,6);
 e('render()');eq(nGlows(),1);e('reorderExercises(0,[1,0]);render()');eq(e('data.ex[1].name'),'A');ok(html().includes('data-level-item="exercise:1" data-level-glow'));ok(!html().includes('data-level-item="exercise:0" data-level-glow'));
 e('go("home")');eq(nGlows(),0);e('go("cat",0)');eq(nGlows(),0);e('go("exercise",1)');eq(nGlows(),0);
 // Aggregate alone: category list and one subsequent home view, then gone.
 seed(68,90);await log(0,72);eq(nGlows(),1);ok(!html().includes('data-level-item="exercise:0" data-level-glow'));e('go("home")');eq(nGlows(),1);ok(html().includes('data-glow-quiet="true"'));e('go("cat",0)');eq(nGlows(),0);ok(!html().includes('data-glow-quiet'));e('go("home")');eq(nGlows(),0);
 // Both simultaneously, one haptic from category, individual frame and aggregate.
 seed(75,80);await log(0,82);eq(nGlows(),2);eq(haptics,1);eq((html().match(/class="milestoneTrack"/g)||[]).length,2);
 ok(!persisted.get('fitness-local-v1').includes('levelGlow'));ok(!persisted.get('fitness-local-v1').includes('categoryGlows'));
 e('go("home")');eq(nGlows(),1);e('go("exercise",0)');eq(nGlows(),0);e('go("cat",0)');eq(nGlows(),0);
 // Logging from the full exercise detail shows no border there; back once to list.
 seed(75,80);await log(0,82,false);eq(e('page'),'exercise');eq(nGlows(),0);e('go("cat",0)');eq(nGlows(),2);e('go("home")');eq(nGlows(),1);e('go("cat",0)');eq(nGlows(),0);
 // Opening another entry consumes everything, including pending dashboard highlight.
 seed(75,80);await log(0,82);eq(nGlows(),2);await log(1,81);eq(nGlows(),0);e('go("home")');eq(nGlows(),0);
 const before=e('JSON.stringify(data)');fail=true;await log(0,100);fail=false;eq(e('JSON.stringify(data)'),before);eq(nGlows(),0);
 // Do not show old persistent RC38 markers, or create highlights on ordinary improvements.
 seed(65,65);e('data.categoryGlows={0:{rank:2,until:Date.now()+1000}};data.ex[0].levelGlow={rank:2,until:Date.now()+1000};render()');eq(nGlows(),0);e('stripOldMilestones(data)');eq(e('data.categoryGlows'),undefined);eq(e('data.ex[0].levelGlow'),undefined);await log(0,69);eq(nGlows(),0);eq(haptics,0);
 // A paused individual earns a milestone but cannot increase aggregate.
 seed(75,80);e('data.ex[0].off=true');await log(0,82);eq(nGlows(),1);e('go("home")');eq(nGlows(),0);
 // Focus check-in at home is a single visible visit.
 e('data={start:day(),days:3,focusTask:"Read",f:{},body:{},ex:[]};go("home")');haptics=0;e('focusDay(true,0)');eq(nGlows(),1);ok(!html().includes('data-glow-quiet'));eq(haptics,1);e('go("cat",2)');eq(nGlows(),0);e('openHabit(0)');eq(nGlows(),0);e('go("home")');eq(nGlows(),0);
 // Focus check-in via the list uses the same lifecycle as strength and cardio.
 e('data={start:day(),days:3,focusTask:"Read",f:{},body:{},ex:[],habits:[{start:day(),days:3,focusTask:"Paint",f:{}}]};go("cat",2);openQuickFocusEntry(0)');get('date').value=e('day()');haptics=0;e('focusDay(true,0)');eq(nGlows(),1);eq(haptics,1);e('reorderExercises(2,[1,0]);render()');ok(html().includes('data-level-item="habit:1" data-level-glow'));e('go("home")');eq(nGlows(),0);e('go("cat",2)');eq(nGlows(),0);
 // Closing app / restoring a backup clears pending and active effects.
 seed(75,80);await log(0,82);eq(nGlows(),2);e('resetMilestones();render()');eq(nGlows(),0);e('go("home")');eq(nGlows(),0);
 seed(75,80);await log(0,82);ctx.restoreFile={files:[{text:async()=>persisted.get('fitness-local-v1')}]};await e('restore(restoreFile)');eq(nGlows(),0);e('go("cat",0)');eq(nGlows(),0);
 eq(e('newMilestone(2.2,2.9)'),null);eq(e('newMilestone(2.9,3).rank'),3);
 ok(/milestonePulse \.62s ease-in-out 3/.test(fs.readFileSync('index.html','utf8')));ok(/milestoneOrbit 5\.4s linear 1\.86s infinite/.test(fs.readFileSync('index.html','utf8')));
 console.log('PASS '+count+' transient level-up glow separation, single-visit navigation, pending home, no persisted data, reordered items and restore assertions');
})().catch(err=>{console.error(err);process.exit(1)});
