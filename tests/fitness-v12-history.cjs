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

reset();let oldest=e('cutoff(1095)');e('data.days=1095;data.start=cutoff(1095);data.ex=[{name:"Bench",unit:"kg",c:0,a:[40,60,80,100],log:{}}];for(let n=1;n<=1095;n++){const d=cutoff(n);data.f[d]=n%2===0;data.body[d]={w:80,fat:20,food:1,amount:2};data.ex[0].log[d]=n}');
const history=()=>get('app').innerHTML.split('id="historyList"')[1]||'';
const countRows=h=>(h.match(/class="line"/g)||[]).length;
for(const [p,j] of [['habit',2],['exercise',0],['body',0]]){
 visit(p,j);let h=history();eq(countRows(h),30);ok(h.includes('29'));ok(get('app').innerHTML.includes(p==='habit'?'30 days':'30 entries'));ok(!get('app').innerHTML.includes('Scroll for older entries'));
 e('selectRange('+JSON.stringify(p)+',"all")');h=history();eq(countRows(h),1095);ok(h.indexOf(d)<h.indexOf(oldest));ok(get('app').innerHTML.includes(p==='habit'?'1,095 days':'1,095 entries'));ok(!get('app').innerHTML.includes('Show more'));
}
visit('profile');e('data.hideBody=true;data.hideNutrition=false');visit('body');e('selectRange("body","all")');eq(countRows(history()),1095);ok(!history().includes('80 kg'));
e('data.body={};for(let n=1;n<=5;n++){data.body[cutoff(n)]={food:1,amount:2}}');visit('body');ok(get('app').innerHTML.includes('5 entries'));ok(!get('app').innerHTML.includes('historyList scrollable'));eq(countRows(history()),5);
e('data.body={}');visit('body');ok(get('app').innerHTML.includes('No entries yet'));
visit('profile');e('data.rem="22:00";render()');ok(!get('app').innerHTML.includes('Daily Focus reminder'));eq(e('data.rem'),'22:00');
e('data.f={};data.hideFocus=false;go("home")');ok(get('app').innerHTML.includes('Did you stay on track today?'));e('focusDay(false)');ok(!get('app').innerHTML.includes('Did you stay on track today?'));
console.log('PASS '+count+' multi-year history and focus reminder assertions');
