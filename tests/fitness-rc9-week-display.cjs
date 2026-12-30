const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const htmlSource=fs.readFileSync('index.html','utf8'),src=htmlSource.split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let persisted=new Map(),count=0,now='2026-12-30T12:00:00';const nodes=new Map();
class TestDate extends Date { constructor(...args){super(...(args.length?args:[now]))} static now(){return +new TestDate()} }
const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){}},addEventListener(){},classList:{add(){},remove(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
const ctx=vm.createContext({Date:TestDate,localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>persisted.set(k,v)},document:{getElementById:get,documentElement:{},hidden:false},window:{scrollTo(){},scrollY:0},console,alert(){},confirm:()=>true,clearTimeout(){},setTimeout(){},URL,Blob,Event:function(){}});
vm.runInContext(src,ctx);const e=c=>vm.runInContext(c,ctx),ok=x=>{assert.ok(x);count++},eq=(a,b)=>{assert.equal(a,b);count++};
const html=()=>get('app').innerHTML;
for(let weekday=0;weekday<7;weekday++){
 now='2026-12-'+String(28+weekday).padStart(2,'0')+'T12:00:00';if(weekday>3)now='2027-01-0'+(weekday-3)+'T12:00:00';
 for(let freq=1;freq<=7;freq++){
   e('data={start:day(),days:365,f:{},body:{},ex:[],focusTask:"Routine",focusFrequencyHistory:{[day()]:'+freq+'}};go("cat",2)');
   eq(e('weeklyDisplayedStatus().target'),freq);eq(e('weeklyDisplayedStatus().done'),0);ok(html().includes('0/'+freq+' this week'));ok(e('weeklyFocusStatus().target')<=freq);
   const p=e('points()');eq(p,0);e('go("home")');ok(html().includes('0/'+freq+' this week'));e('focusDay(true)');eq(e('weeklyDisplayedStatus().done'),1);ok(html().includes('1/'+freq+' this week'));
 }
}
now='2026-12-30T12:00:00';
e('data={start:"2026-12-30",days:365,f:{},body:{},ex:[],focusTask:"Daily",focusFrequencyHistory:{"2026-12-30":7},habits:[{start:day(),days:365,f:{},focusTask:"Six",focusFrequencyHistory:{[day()]:6}},{start:day(),days:365,f:{},focusTask:"Five",focusFrequencyHistory:{[day()]:5}}]};go("cat",2)');for(const n of [5,6,7])ok(html().includes('0/'+n+' this week'));eq(e('weeklyDisplayedStatus(day(),data.habits[0]).target'),6);eq(e('weeklyFocusStatus(day(),data.habits[0]).target'),5);
e('data.f["2026-12-28"]=true;data.f["2026-12-29"]=true;data.f["2026-12-30"]=true;data.focusFrequencyHistory={"2026-12-30":2}');eq(e('weeklyDisplayedStatus().done'),2);eq(e('weeklyDisplayedStatus().target'),2);
now='2027-01-04T12:00:00';eq(e('weeklyDisplayedStatus().done'),0);eq(e('weeklyDisplayedStatus().target'),2);
ok(htmlSource.includes('46%{transform:translate(28%,-10px)'));ok(htmlSource.includes('47%{transform:translate(28%,-10px)'));ok(htmlSource.includes('opacity:1;z-index:0}'));ok(htmlSource.includes('0%,47%{box-shadow'));ok(htmlSource.includes('setTimeout(remove,500)'));ok(htmlSource.includes('Short starting weeks and paused days have proportionally reduced requirements for scoring'));
console.log('PASS '+count+' weekly display all 49 start/frequency combinations, current count, partial scoring, cross-week reset, independent habits and card-layer sequencing assertions');
