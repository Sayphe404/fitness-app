const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const htmlSource=fs.readFileSync('index.html','utf8'),src=htmlSource.split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let persisted=new Map(),count=0, reduced=false;const nodes=new Map();
class TestDate extends Date { constructor(...args){super(...(args.length?args:['2026-12-30T12:00:00']))} static now(){return +new TestDate()} }
const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){}},addEventListener(){},classList:{add(){},remove(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
const ctx=vm.createContext({Date:TestDate,localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>persisted.set(k,v)},document:{getElementById:get,documentElement:{},hidden:false},window:{scrollTo(){},scrollY:0},console,alert(){},confirm:()=>true,clearTimeout(){},setTimeout(){},matchMedia:()=>({matches:reduced}),URL,Blob,Event:function(){}});
vm.runInContext(src,ctx);const e=c=>vm.runInContext(c,ctx),ok=x=>{assert.ok(x);count++},eq=(a,b)=>{assert.equal(a,b);count++};
const html=()=>get('app').innerHTML;
function depth(n){const markup=html();eq((markup.match(/class="habitBack layer/g)||[]).length,Math.max(0,Math.min(3,n)-1));eq((markup.match(/id="habitFront"/g)||[]).length,n>0?1:0);eq(markup.includes('id="habitNext"'),n>1);if(n>0)ok(markup.includes('data-depth="'+Math.min(3,n)+'"'))}
e('data.focusTask="Clarinet";data.habits=Array.from({length:4},(_,j)=>({focusTask:"Routine "+(j+2),start:day(),days:365,f:{}}));persist();go("home")');depth(5);ok(html().includes('0/5 answered'));ok(html().includes('Clarinet'));ok(!html().includes('Routine 2'));
const before=e('JSON.stringify(data)');for(let j=2;j<=5;j++){e('skipHabit()');depth(5);ok(html().includes('Routine '+j));eq(e('JSON.stringify(data)'),before)}e('skipHabit()');ok(html().includes('Clarinet'));eq(e('JSON.stringify(data)'),before);
reduced=true;e('skipHabit()');ok(html().includes('Routine 2'));eq(e('JSON.stringify(data)'),before);reduced=false;
e('focusDay(true,1)');depth(4);ok(html().includes('Routine 3'));ok(html().includes('1/5 answered'));e('focusDay(false,2)');depth(3);ok(html().includes('Routine 4'));e('focusDay(true,3)');depth(2);ok(html().includes('Routine 5'));e('focusDay(true,4)');depth(1);ok(html().includes('Clarinet'));e('focusDay(false,0)');depth(0);ok(!html().includes('id=focusQuip'));ok(!html().includes('class=prompt'));eq(e('pendingHabits().length'),0);
ok(htmlSource.includes('@keyframes habitToBack'));ok(htmlSource.includes('@keyframes habitToFront'));ok(htmlSource.includes('prefers-reduced-motion:reduce'));ok(htmlSource.includes('aria-hidden="true"'));ok(htmlSource.includes('habitTransition'));ok(htmlSource.includes('Skip for now, next habit'));
console.log('PASS '+count+' card deck depth, next controls, skip order, no data change, answer advancement, reduced-motion and completion assertions');
