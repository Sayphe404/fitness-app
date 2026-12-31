const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let persisted=new Map(),blob,count=0,notes=[],confirmation=true;
let nodes=new Map();
const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){},getPropertyValue(){return ''}},addEventListener(){},classList:{add(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
function make(){nodes=new Map();const c=vm.createContext({localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>persisted.set(k,v)},document:{getElementById:get,documentElement:{},hidden:false,createElement:()=>({click(){}})},window:{scrollTo(){},scrollY:0},console,alert:t=>notes.push(t),confirm:()=>confirmation,clearTimeout(){},setTimeout(){},URL:{createObjectURL:b=>(blob=b,'blob:test')},Blob,Event:function(){}});vm.runInContext(src,c);return c}
let ctx=make();const e=s=>vm.runInContext(s,ctx);const eq=(a,b)=>{assert.equal(a,b);count++},ok=x=>{assert.ok(x);count++};const near=(a,b)=>ok(Math.abs(a-b)<1e-8);
const fill=obj=>{for(const [k,v] of Object.entries(obj))get(k).value=String(v)};
const visit=(p,i=0)=>{e('go('+JSON.stringify(p)+','+i+')');get('date').value=e('day()');get('date').dataset.min=''};
(async()=>{
 // A completely empty storage, then one uninterrupted first-user journey.
 visit('home');eq(persisted.size,1); // quote cycling stores a separate local key
 eq(e('data.name'),'Future Me');ok(e("data.pic.startsWith('data:image/jpeg;base64,')"));ok(get('app').innerHTML.includes('class=avatar'));ok(get('app').innerHTML.includes('Future Me'));ok(e('validBackup(data)'));eq(e('data.ex.length'),0);eq(e('keys(data.f).length'),0);eq(e('keys(data.body).length'),0);
 eq(e('level(0)'),1);eq(e('level(1)'),1);eq(e('level(2)'),1);eq(e('focusFrequency()'),7);ok(get('app').innerHTML.includes('Set your first goal'));
 visit('profile');e("openAvatar('profile')");e('removePic()');e('saveAvatar()');eq(e('data.pic'),'');visit('home');ok(get('app').innerHTML.includes('class=avatar>F'));visit('profile');fill({name:'Regression Player'});get('app').oninput({target:{id:'name'}});eq(e('data.name'),'Regression Player');
 visit('home');await get('app').onchange({target:{id:'mood',value:'1'}});eq(e('data.status'),1);
 e('newC=0');visit('edit',-1);fill({exname:'Bench Press',repScheme:'3 × 10',unit:'kg',a0:40,a1:60,a2:80,a3:100});await e('submitForm()');eq(e('data.ex.length'),1);eq(e('page'),'exercise');
 visit('entry',0);fill({value:66.6});await e('submitForm()');near(e('level(0)'),2.33);near(e('ringProgress(level(0))'),33);eq(e('gainTrend(0)'),null);
 visit('edit',0);fill({exname:'Bench Press',repScheme:'3 × 12',unit:'kg',a0:40,a1:60,a2:80,a3:100});ok(e('autoSaveExercise()'));eq(e('data.ex[0].repScheme'),'3 × 12');near(e('level(0)'),2.33);
 e('newC=1');visit('edit',-1);fill({exname:'5 km Run',unit:'minutes',a0Min:40,a0Sec:0,a1Min:32,a1Sec:0,a2Min:26,a2Sec:0,a3Min:22,a3Sec:0});await e('submitForm()');eq(e('data.ex.length'),2);eq(e('data.ex[1].c'),1);
 visit('entry',1);fill({valueMin:30,valueSec:30});await e('submitForm()');near(e('level(1)'),2.25);eq(e('formatDuration(last(data.ex[1].log))'),'30:30');
 visit('habitEdit',2);fill({days:365,focusFrequency:2,focusTask:'Read for 20 minutes'});await e('submitForm()');eq(e('focusFrequency()'),3);eq(e('data.focusTask'),'Read for 20 minutes');
 visit('home');e('focusDay(true)');eq(e('data.f[day()]'),true);eq(e('weeklyFocusStatus().done'),1);eq(e('points()'),2);ok(!get('app').innerHTML.includes('Did you stick to your habit today?'));
 visit('bodyEntry');fill({w:82.4,fat:18.5,food:1,amount:2});await e('submitForm()');eq(e('data.body[day()].w'),82.4);eq(e('data.body[day()].fat'),18.5);eq(e('nutritionLight(data.body[day()])'),1);
 visit('profile');ok(e("setVisible('nutrition',false)"));eq(e('shown("nutrition")'),false);eq(e('data.body[day()].food'),1);ok(e("setVisible('nutrition',true)"));eq(e('shown("nutrition")'),true);
 // Reload the exact same storage and export the complete user profile.
 const before=e('JSON.stringify(data)');ctx=make();eq(e('JSON.stringify(data)'),before);visit('home');ok(get('app').innerHTML.includes('Regression Player'));ok(get('app').innerHTML.includes('33%'));ok(get('app').innerHTML.includes('25%'));ok(get('app').innerHTML.includes('1/'));ok(get('app').innerHTML.includes('82.4 kg'));e('backup()');const saved=await blob.text();eq(saved,before);
 // Simulate new browser/host and restore the whole first-use profile with no previous records.
 persisted=new Map();ctx=make();eq(e('data.ex.length'),0);await e('restore')({files:[{text:async()=>saved}]});eq(e('JSON.stringify(data)'),before);eq(e('data.name'),'Regression Player');eq(e('data.ex.length'),2);eq(e('focusFrequency()'),3);eq(e('data.body[day()].food'),1);ok(notes.length===0);
 // A saved v1.0.0 profile is never replaced with the new stock profile.
 const previous=JSON.parse(saved);previous.name='My custom profile';previous.pic='data:image/jpeg;base64,abc=';
 persisted.set('fitness-local-v1',JSON.stringify(previous));ctx=make();eq(e('data.name'),'My custom profile');eq(e('data.pic'),'data:image/jpeg;base64,abc=');eq(e('JSON.stringify(data)'),JSON.stringify(previous));
 delete previous.pic;persisted.set('fitness-local-v1',JSON.stringify(previous));ctx=make();eq(e('data.pic'),undefined);eq(e('data.name'),'My custom profile');
 console.log('PASS '+count+' continuous first-start, all sections, autosave, reload, export and fresh-origin restore assertions');
})().catch(err=>{console.error(err);process.exit(1)});
