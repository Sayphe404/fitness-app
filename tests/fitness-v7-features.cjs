const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0].replace(/const buckPayPalHandle='[^']*';/, "const buckPayPalHandle='ExampleHandle';");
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
 const parts=['photo','mood','strength','cardio','focus','body','nutrition','buck'];
 const markup=()=>get('app').innerHTML;
 const toggle=async(part,checked)=>{
  const id='show'+part[0].toUpperCase()+part.slice(1);
  await e("$('app').onchange")({target:{id,checked,dataset:{visibility:part}}});
 };
 visit('profile');ok(markup().includes('Dashboard visibility'));ok(!markup().includes('class="visibilityMenu" open'));
 for(const part of parts){ok(e('shown('+JSON.stringify(part)+')'));ok(markup().includes('Show '+(part==='buck'?'Buck the Dev':part[0].toUpperCase()+part.slice(1))))}
 // Toggle through real event handler, then verify every dashboard combination.
 e("data.name='Demo Player';data.status=5;data.pic='data:image/jpeg;base64,abc=';data.ex=[{name:'Bench',unit:'kg',a:[40,60,80,100],c:0,log:{[day()]:70}}];data.body={[day()]:{w:80,fat:20,food:1,amount:2}};persist()")
 for(const part of parts){await toggle(part,false);eq(e('shown('+JSON.stringify(part)+')'),false);ok(markup().includes('class="visibilityMenu" open'))}
 visit('home');let h=markup();ok(h.includes('Demo Player'));ok(!h.includes('class="buckCard"'));ok(h.includes('profileName'));ok(h.includes('aria-hidden="true"'));ok(!h.includes('class=avatar'));ok(!h.includes('data-choice="mood"'));ok(!h.includes('<h2>'));ok(!h.includes('class=card'));eq(e('data.status'),5);eq(e('data.pic'),'data:image/jpeg;base64,abc=');eq(e('data.ex[0].log[day()]'),70);
 visit('profile');ok(!markup().includes('class="visibilityMenu" open'));
 for(const part of parts)await toggle(part,true);
 visit('home');h=markup();ok(h.includes('class=avatar'));ok(h.includes('data-choice="mood"'));ok(h.includes('Strength'));ok(h.includes('Cardio'));ok(h.includes('id=daily'));ok(h.includes('Body & Nutrition'));ok(h.includes('80 kg'));
 for(let mask=0;mask<256;mask++){
  e('for(const [j,part] of Object.keys(visibilityFlags).entries())data[visibilityFlags[part]]=!(('+mask+'>>j)&1);go("home")');
  h=markup();eq(h.includes('class=avatar'),!!(mask&1));eq(h.includes('data-choice="mood"'),!!(mask&2));eq(h.includes('>Strength<'),!!(mask&4));eq(h.includes('>Cardio<'),!!(mask&8));eq(h.includes('id=daily'),!!(mask&16));eq(h.includes('<h2>Fitness</h2>'),!!(mask&28));eq(h.includes('80 kg'),!!(mask&32));eq(h.includes('Nutrition Trend'),!!(mask&64));eq(h.includes('class="buckCard"'),!!(mask&128));ok(h.includes('profileName'));
 }
 // Legacy settings preserved independently, including original combined hide.
 reset();e('data.hide=true;data.hiddenPic=true;data.hideFocus=true');eq(e('shown("body")'),false);eq(e('shown("nutrition")'),false);eq(e('shown("photo")'),false);eq(e('shown("focus")'),false);eq(e('shown("mood")'),true);
 visit('profile');await toggle('body',true);eq(e('shown("body")'),true);eq(e('shown("nutrition")'),false);
 await toggle('nutrition',true);eq(e('shown("nutrition")'),true);await toggle('body',false);eq(e('shown("nutrition")'),true);
 // Nutrition matrix, incomplete entries distinct from neutral, and non-canceling trend.
 reset();
 const matrix=[[2,1,2],[2,0,2],[3,2,3]];
 for(let food=0;food<=3;food++)for(let amount=0;amount<=3;amount++)eq(e('nutritionLight({food:'+food+',amount:'+amount+'})'),food&&amount?matrix[food-1][amount-1]:null);
 const records={};records[d]={food:1,amount:1};records[old]={food:1,amount:3};records[stale]={food:3,amount:3};e('data.body='+JSON.stringify(records));eq(e('nutritionSummary().count'),2);eq(e('nutritionSummary().light'),null);ok(e('nutritionTrend().includes("2/7 days logged")'));
 records[older]={food:1,amount:2};e('data.body='+JSON.stringify(records));eq(e('nutritionSummary().count'),3);eq(e('nutritionSummary().quantity'),'Variable');eq(e('nutritionSummary().quality'),'Healthy');eq(e('nutritionSummary().light'),0+2);ok(e('nutritionTrend().includes("Variable")'));
 for(const [food,amount,light] of [[1,2,1],[2,2,0],[1,1,2],[3,3,3]]){
  e('for(const d of [day(),cutoff(2),cutoff(3)])data.body[d]={food:'+food+',amount:'+amount+'}');
  eq(e('nutritionSummary().light'),light);
 }
 // Independent form edits, history, and scoped deletion preserve hidden data.
 reset();e('data.body={[day()]:{w:80,fat:20,food:3,amount:1},[cutoff(2)]:{w:81,fat:21,food:0,amount:0},[cutoff(3)]:{w:null,fat:null,food:1,amount:2}}');
 visit('profile');await toggle('nutrition',false);visit('body');ok(markup().includes('<h2>Body</h2>'));ok(!markup().includes('Nutrition colors'));ok(!markup().includes('Unhealthy'));eq(e('keys(visibleBodyHistory()).length'),2);
 visit('bodyEntry',0,d);ok(markup().includes('id="w"'));ok(!markup().includes('id="food"'));fill({w:82,fat:19});await submit();eq(e('data.body[day()].w'),82);eq(e('data.body[day()].food'),3);eq(e('data.body[day()].amount'),1);
 visit('profile');await toggle('body',false);await toggle('nutrition',true);visit('body');ok(markup().includes('<h2>Nutrition</h2>'));ok(!markup().includes('Body measurement'));ok(markup().includes('Unhealthy'));ok(!markup().includes('82 kg'));eq(e('keys(visibleBodyHistory()).length'),2);
 visit('bodyEntry',0,d);ok(!markup().includes('id="w"'));ok(markup().includes('id="food"'));fill({food:2,amount:2});await submit();eq(e('data.body[day()].w'),82);eq(e('data.body[day()].fat'),19);eq(e('data.body[day()].food'),2);
 visit('bodyEntry',0,d);e('eraseBody()');eq(e('data.body[day()].w'),82);eq(e('data.body[day()].food'),0);
 visit('profile');await toggle('body',true);await toggle('nutrition',false);visit('bodyEntry',0,d);fill({w:84,fat:18});await submit();eq(e('data.body[day()].w'),84);
 visit('profile');await toggle('nutrition',true);visit('bodyEntry',0,d);fill({w:84,fat:18,food:1,amount:2});await submit();
 visit('profile');await toggle('nutrition',false);visit('bodyEntry',0,d);e('eraseBody()');eq(e('data.body[day()].w'),null);eq(e('data.body[day()].food'),1);
 visit('profile');await toggle('nutrition',true);visit('bodyEntry',0,d);e('eraseBody()');eq(e('data.body[day()]'),undefined);
 visit('profile');failWrite=true;eq(e('setVisible("mood",false)'),false);eq(e('shown("mood")'),true);failWrite=false;
 e('persist()');let snapshot=e('JSON.stringify(data)');ctx=makeCtx();vm.runInContext(src,ctx);eq(e('JSON.stringify(data)'),snapshot);
 console.log('PASS '+count+' dashboard, nutrition and data-preservation assertions');
}
main().catch(e=>{console.error(e);process.exit(1)});
