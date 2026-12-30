const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const htmlSource=fs.readFileSync('index.html','utf8'),src=htmlSource.split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let persisted=new Map(),count=0,alerts=[],scheduled=[],haptics=0,reduced=false,clock=0,failWrite=false;const nodes=new Map();
const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){}},addEventListener(){},classList:{add(){},remove(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
function visual(){
 const progress={style:{}},label={textContent:'Level 3/4'},hint={innerHTML:'original'},classes=new Set(),holder={querySelector:q=>q==='.statLevel'?label:hint,classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}};
 const svg={isConnected:true,querySelector:()=>progress,closest:q=>holder,setAttribute:(k,v)=>svg[k]=v};return {svg,progress,label,hint,classes}
}
let rings={0:visual(),1:visual(),2:visual()};
const ctx=vm.createContext({localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>{if(failWrite)throw Error('Storage full');persisted.set(k,v)}},document:{getElementById:get,documentElement:{},hidden:false,querySelector:q=>{const m=q.match(/data-stat="(\d)"/);return m?rings[m[1]]?.svg:null}},window:{scrollTo(){},scrollY:0},console,alert:t=>alerts.push(t),confirm:()=>true,clearTimeout(){},setTimeout:(fn,ms)=>{scheduled.push({fn,t:clock+ms})},matchMedia:()=>({matches:reduced}),navigator:{vibrate:n=>{haptics++;eq(n,45);return true}},URL,Blob,Event:function(){}});
vm.runInContext(src,ctx);const e=c=>vm.runInContext(c,ctx),ok=x=>{assert.ok(x);count++},eq=(a,b)=>{assert.equal(a,b);count++};function advance(ms){const end=clock+ms;while(1){scheduled.sort((a,b)=>a.t-b.t);const x=scheduled[0];if(!x||x.t>end)break;scheduled.shift();clock=x.t;x.fn()}clock=end}
function fresh(){rings={0:visual(),1:visual(),2:visual()};scheduled=[];clock=0;haptics=0;reduced=false}
function seed(v=82){e('data={start:day(),days:100,f:{},body:{},ex:[{c:0,name:"Bench",unit:"kg",a:[40,60,80,100],log:{[day()]:'+v+'}}],focusTask:"Read",habits:[{start:day(),days:100,f:{},focusTask:"Paint"}]};go("home")')}
(async()=>{
 ok(!htmlSource.includes('circle.progress{animation:fill'));ok(htmlSource.includes('circle.progress{transition:none}'));ok(htmlSource.includes('prefers-reduced-motion:reduce'));
 eq(e('statChangePlan(2.75,2.75)'),null);eq(e('statChangePlan(2.75,3.1).up'),true);eq(e('statChangePlan(2.75,3.1).from'),2);eq(e('statChangePlan(2.75,3.1).to'),3);eq(e('statChangePlan(3.1,3.3).same'),true);eq(e('statChangePlan(3.1,2.9).up'),false);
 seed();fresh();e('animateSavedStat(0,2.75)');eq(rings[0].label.textContent,'Level 2/4');eq(rings[0].progress.style.strokeDasharray,'75 100');eq(rings[1].progress.style.strokeDasharray,undefined);eq(rings[2].progress.style.strokeDasharray,undefined);eq(haptics,0);
 advance(60);eq(rings[0].progress.style.strokeDasharray,'100 100');advance(380);eq(rings[0].label.textContent,'Level 3/4');eq(rings[0].progress.style.strokeDasharray,'0 100');ok(rings[0].classes.has('statPulse'));ok(rings[0].hint.innerHTML.includes('LEVEL UP'));eq(haptics,1);advance(600);ok(Math.abs(parseFloat(rings[0].progress.style.strokeDasharray)-10)<1e-8);advance(700);eq(rings[0].hint.innerHTML,'original');ok(!rings[0].classes.has('statPulse'));eq(rings[1].progress.style.strokeDasharray,undefined);eq(rings[2].progress.style.strokeDasharray,undefined);
 // Level 4 stays full, no reset to zero; same-level improvement is quiet.
 seed(100);fresh();e('animateSavedStat(0,3.5)');advance(1000);eq(rings[0].progress.style.strokeDasharray,'100 100');eq(rings[0].label.textContent,'Level 4/4');eq(haptics,1);
 seed(70);fresh();e('animateSavedStat(0,2.25)');advance(500);eq(rings[0].progress.style.strokeDasharray,'50 100');eq(haptics,0);ok(!rings[0].classes.has('statPulse'));
 seed(70);fresh();e('animateSavedStat(0,2.5)');advance(500);eq(rings[0].progress.style.strokeDasharray,undefined);eq(haptics,0);
 // Reduced motion still displays correct final rank, and detachment prevents delayed work.
 seed(82);fresh();reduced=true;e('animateSavedStat(0,2.75)');ok(Math.abs(parseFloat(rings[0].progress.style.strokeDasharray)-10)<1e-8);eq(rings[0].label.textContent,'Level 3/4');ok(!rings[0].classes.has('statPulse'));eq(haptics,1);advance(1200);
 seed(82);fresh();e('animateSavedStat(0,2.75)');rings[0].svg.isConnected=false;advance(1500);eq(haptics,0);eq(rings[0].progress.style.strokeDasharray,'75 100');
 // Skipping and page transitions never trigger any of the effects.
 seed(82);fresh();const before=e('JSON.stringify(data)');e('skipHabit();go("cat",2);go("home");skipHabit()');eq(e('JSON.stringify(data)'),before);for(const n of [0,1,2])eq(rings[n].progress.style.strokeDasharray,undefined);eq(haptics,0);
 // A saved log triggers the actual code path; a failed write cannot trigger an effect.
 seed(75);fresh();e('go("cat",0);openQuickEntry(0)');get('date').value=e('day()');get('value').value='82';await e('submitForm()');eq(e('page'),'cat');eq(e('data.ex[0].log[day()]'),82);advance(500);eq(haptics,1);eq(rings[0].label.textContent,'Level 3/4');
 seed(75);fresh();e('go("cat",0);openQuickEntry(0)');get('date').value=e('day()');get('value').value='82';failWrite=true;await e('submitForm()');failWrite=false;advance(1000);eq(haptics,0);eq(rings[0].progress.style.strokeDasharray,undefined);
 console.log('PASS '+count+' actual stat-change transitions, full Level 4, unchanged circles, reduced motion, stale animation, skip and saved/failed write assertions');
})().catch(err=>{console.error(err);process.exit(1)});
