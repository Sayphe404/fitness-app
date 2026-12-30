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

reset();visit('profile');ok(get('app').innerHTML.includes('<div class="titleLine"><h2>Profile & settings</h2><small>Saves automatically.</small></div>'));
e('data.ex=[{name:"A",c:0,a:[1,2,3,4],unit:"kg",log:{[day()]:2}},{name:"B",c:0,a:[1,2,3,4],unit:"kg",log:{}},{name:"C",c:0,a:[1,2,3,4],unit:"kg",log:{}}]');visit('edit',0);ok(get('app').innerHTML.includes('<div class="titleLine"><h2>Edit exercise</h2><small id="editSaveStatus"'));
e('go("cat",0);openQuickEntry(0)');ok(get('app').innerHTML.includes('<div class="titleLine"><h2>A</h2><small>Edit entry</small></div>'));visit('cat',0);
const rows=[],calls=[];let ghostRemoved=false,bodyGhost,reduce=false,frame=0;
const list={children:rows,getBoundingClientRect:()=>({top:100}),insertBefore(row,target){rows.splice(rows.indexOf(row),1);rows.splice(target?rows.indexOf(target):rows.length,0,row)},setPointerCapture(){},hasPointerCapture(){return true},releasePointerCapture(){}};
for(let j=0;j<3;j++){
 const row={dataset:{orderIndex:String(j)},classes:new Set(),classList:{add(x){row.classes.add(x)}},get offsetTop(){return rows.indexOf(row)*90},get offsetHeight(){return 80},get nextElementSibling(){return rows[rows.indexOf(row)+1]||null},getBoundingClientRect(){return {top:100+row.offsetTop,left:40,width:330,height:80}},cloneNode(){return {classList:{add(x){calls.push(x)}},removeAttribute(){},setAttribute(){},querySelectorAll(){return []},style:{setProperty(){}},remove(){ghostRemoved=true}}},animate(frames,options){calls.push({frames,options});return {cancel(){calls.push('cancel')}}}};
 rows.push(row);
}
nodes.set('exerciseList',list);ctx.getComputedStyle=()=>({getPropertyValue:()=> '#f1bcf4'});ctx.document.body={appendChild(g){bodyGhost=g}};ctx.requestAnimationFrame=()=>++frame;ctx.cancelAnimationFrame=()=>{};ctx.matchMedia=()=>({matches:reduce});
function dragEvent(y,row=rows[0]){return {isPrimary:true,button:0,pointerId:1,clientY:y,currentTarget:{closest:()=>row},preventDefault(){}}}
e('beginExerciseDrag')(dragEvent(140),0);eq(e('dragState.active'),false);e('moveExerciseDrag')(dragEvent(143));eq(e('dragState.active'),false);e('moveExerciseDrag')(dragEvent(335));eq(e('dragState.active'),true);ok(rows[2].classes.has('dragPlaceholder'));eq(rows.map(r=>r.dataset.orderIndex).join(''),'120');ok(calls.includes('dragGhost'));ok(bodyGhost.inert);ok(bodyGhost.style.transform.includes('295px'));ok(calls.some(x=>x.options?.duration===180));
e('finishExerciseDrag')({pointerId:1},true);ok(ghostRemoved);eq(e('dragState'),null);eq(e('data.ex.map(x=>x.name).join("")'),'BCA');eq(e('data.ex[2].log[day()]'),2);
// Cancel returns to the persisted order; reduced motion avoids sprite animations.
rows.forEach((row,j)=>row.dataset.orderIndex=String(j));calls.length=0;ghostRemoved=false;reduce=true;e('beginExerciseDrag')(dragEvent(140),0);e('moveExerciseDrag')(dragEvent(335));ok(!calls.some(x=>x.options));e('finishExerciseDrag')({pointerId:1},false);eq(e('data.ex.map(x=>x.name).join("")'),'BCA');ok(ghostRemoved);
console.log('PASS '+count+' title layout, drag ghost and animation assertions');
