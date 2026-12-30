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

reset();visit('profile');const h=get('app').innerHTML;
ok(h.includes('Dashboard visibility'));ok(h.includes('<details id="helpMenu" class="helpMenu"><summary>Help Center</summary>'));ok(h.indexOf('Help Center')>h.indexOf('Dashboard visibility'));
for(const topic of ['Levels & circles','How Gains work','Cardio time','How Focus works','Body trends','Nutrition colors'])ok(h.includes('<summary>'+topic+'</summary>'));
ok(h.includes('Meeting your weekly target earns the same progress, whether you aim for once or seven times a week.'));
ok(h.includes('33% filled ring'));ok(h.includes('latest 2 with the previous 2'));ok(h.includes('latest 3 with the previous 3'));ok(h.includes('missed check-in costs half a day'));ok(h.includes('At least two measurements'));ok(h.includes('Nutrition colors'));
for(const [p,j] of [['home',0],['cat',0],['cat',1],['cat',2],['body',0]]){
 visit(p,j);const a=get('app').innerHTML;for(const topic of ['How Gains work','How Focus works','Nutrition colors','Help Center'])ok(!a.includes(topic));
}
visit('cat',2);ok(get('app').innerHTML.includes('Prove to yourself'));ok(get('app').innerHTML.includes('Daily check-in'));visit('habitEdit',2);ok(get('app').innerHTML.includes('Habit (optional)'));ok(get('app').innerHTML.includes('Goal duration (days)'));
e('for(const part of Object.keys(visibilityFlags))data[visibilityFlags[part]]=true');visit('profile');ok(get('app').innerHTML.includes('How Focus works'));ok(get('app').innerHTML.includes('Nutrition colors'));
console.log('PASS '+count+' Help Center placement and accessibility assertions');
