const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),src=html.split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0],fixture=fs.readFileSync('demo/Squatward-demo.json','utf8');
class TestDate extends Date{constructor(...a){super(...(a.length?a:['2026-12-30T12:00:00']))}static now(){return +new TestDate()}}
let count=0,confirmAnswer=true,blob,alerts=[];const memory=new Map(),nodes=new Map();
const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,hidden:false,dataset:{min:''},style:{setProperty(){},getPropertyValue(){return ''}},setAttribute(){},addEventListener(){},classList:{add(){},remove(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
function make(s=src){const c=vm.createContext({Date:TestDate,localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)},document:{getElementById:get,documentElement:{},hidden:false,createElement:()=>({click(){}})},window:{scrollTo(){},scrollY:0},console,alert:t=>alerts.push(t),confirm:()=>confirmAnswer,clearTimeout(){},setTimeout(){},URL:{createObjectURL:b=>(blob=b,'blob:test')},Blob,Event:function(){}});vm.runInContext(s,c);return x=>vm.runInContext(x,c)}
const eq=(a,b)=>{assert.equal(a,b);count++},ok=x=>{assert.ok(x);count++},near=(a,b)=>ok(Math.abs(a-b)<1e-8);
(async()=>{
 const e=make(src.replace(/const buckPayPalHandle='[^']*';/,"const buckPayPalHandle='';"));
 e('go("home")');eq(e('data.ex.length'),0);eq(e('keys(data.body).length'),0);ok(!get('app').innerHTML.includes('class="buckCard"'));
 e('go("profile")');ok(!get('app').innerHTML.includes('Show Buck the Dev'));e('go("home")');
 const orig=e('JSON.stringify(data)');confirmAnswer=false;await e('restore')({files:[{text:async()=>fixture}]});eq(e('JSON.stringify(data)'),orig);
 confirmAnswer=true;await e('restore')({files:[{text:async()=>fixture}]});eq(e('data.name'),'Squatward');eq(e('data.pic'),undefined);eq(e('keys(data.body).length'),1095);eq(e('data.ex.length'),6);eq(e('allHabits().length'),3);eq(e('activeHabits().length'),2);ok(e('validBackup(data)'));eq(memory.get('fitness-local-v1-previous'),orig);
 eq(e('filteredDates(data.body,"30").length'),29);eq(e('filteredDates(data.body,"90").length'),89);eq(e('filteredDates(data.body,"all").length'),1095);eq(e('keys(data.ex[0].log).length'),302);near(e('level(0)'),2.96875);near(e('ringProgress(level(0))'),96.875);
 e('go("entry",0)');get('date').value=e('day()');get('value').value='82.5';await e('submitForm()');near(e('level(0)'),3.03125);near(e('ringProgress(level(0))'),3.125);
 e('go("body")');e('selectRange("body","all")');ok(get('app').innerHTML.includes('1,095 entries'));e('go("home")');ok(get('app').innerHTML.includes('Squatward'));
 e('backup()');const back=await blob.text();eq(JSON.parse(back).ex[0].log['2026-12-30'],82.5);await e('restore')({files:[{text:async()=>orig}]});eq(e('JSON.stringify(data)'),orig);eq(alerts.length,0);
 ok(!fixture.includes('base64'));ok(!fixture.includes('paypal'));ok(!fixture.includes('@'));ok(fs.readFileSync('demo/index.html','utf8').includes('download="Squatward-demo.json"'));ok(fs.readFileSync('.github/workflows/release-gate.yml','utf8').includes('cp demo/index.html demo/Squatward-demo.json _site/demo/'));
 const live=make();live('go("home")');eq(live('buckBaseURL()'),'https://www.paypal.me/soerenrieckmann');eq(live('buckURL("1")'),'https://www.paypal.me/soerenrieckmann/1.00EUR');eq(live('buckURL("5")'),'https://www.paypal.me/soerenrieckmann/5.00EUR');ok(get('app').innerHTML.includes('class="buckCard"'));ok(get('app').innerHTML.includes('href="https://www.paypal.me/soerenrieckmann/1.00EUR"'));ok(get('app').innerHTML.includes('href="https://www.paypal.me/soerenrieckmann"'));live('go("profile")');ok(get('app').innerHTML.includes('Show Buck the Dev'));
 console.log('PASS '+count+' optional demo, explicit restore, full histories, level-up, return to personal data, and configured/unconfigured support assertions');
})().catch(err=>{console.error(err);process.exit(1)});
