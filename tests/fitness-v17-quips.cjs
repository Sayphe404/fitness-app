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

reset();let a=e('quip()');eq(e('focusQuips.length'),19);eq(e('new Set(focusQuips).size'),19);let seen=new Set([a]);for(let n=1;n<19;n++){let v=e('advanceQuip()');ok(!seen.has(v));seen.add(v)}eq(seen.size,19);eq(e('advanceQuip()'),a);
for(const answer of [true,false]){
 reset();visit('home');let q=e('quipIndex');ok(get('app').innerHTML.includes('id=focusQuip'));
 visit('profile');visit('home');ok(e('quipIndex')!==q);q=e('quipIndex');
 e('onAppVisibility()');ok(e('quipIndex')!==q);q=e('quipIndex');
 e('focusDay('+answer+')');eq(e('data.f[day()]'),answer);eq(e('quipIndex'),q);ok(!get('app').innerHTML.includes('id=focusQuip'));ok(!get('app').innerHTML.includes('Did you stay on track today?'));
 visit('profile');visit('home');eq(e('quipIndex'),q);ok(!get('app').innerHTML.includes('id=focusQuip'));
 e('onAppVisibility()');eq(e('quipIndex'),q);
 const stored=persisted.get('fitness-focus-quip-v2');ctx=makeCtx();vm.runInContext(src,ctx);e('render()');eq(e('quipIndex'),null);eq(persisted.get('fitness-focus-quip-v2'),stored);ok(!get('app').innerHTML.includes('id=focusQuip'));
 visit('focusEntry',2,d);e('eraseFocus()');visit('home');ok(get('app').innerHTML.includes('id=focusQuip'));ok(persisted.get('fitness-focus-quip-v2')!==stored);
}
reset();visit('focusEntry',2,d);e('focusDay(true)');visit('home');ok(!get('app').innerHTML.includes('id=focusQuip'));
reset();visit('focusEntry',2,old);e('focusDay(true)');visit('home');ok(get('app').innerHTML.includes('id=focusQuip'));
visit('profile');e('setFocusVisible(false)');visit('home');ok(!get('app').innerHTML.includes('id=focusQuip'));
console.log('PASS '+count+' quote rotation and post-check-in hiding assertions');
