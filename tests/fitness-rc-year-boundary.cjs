const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let now='2026-12-28T12:00:00';class TestDate extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return +new TestDate()}}
const nodes=new Map();const get=id=>{if(!nodes.has(id))nodes.set(id,{style:{setProperty(){}},addEventListener(){},dataset:{},classList:{add(){}}});return nodes.get(id)};
const ctx=vm.createContext({Date:TestDate,localStorage:{getItem:k=>null,setItem(){}},document:{getElementById:get,documentElement:{},hidden:false},window:{scrollTo(){}},console,alert(){},confirm(){return true},clearTimeout(){},setTimeout(){}});
vm.runInContext(src,ctx);const e=code=>vm.runInContext(code,ctx);
e("data={start:'2026-12-21',days:365,f:{},body:{},ex:[],focusFrequencyHistory:{'2026-12-21':4}}");
let n=0;function eq(a,b){assert.equal(a,b);n++}function at(date,count){now=date+'T12:00:00';const w=e('weeklyFocusStatus()');eq(w.done,count);eq(w.target,4);return e('points()')}
e("data.f['2026-12-28']=true;data.f['2026-12-30']=true");
at('2026-12-31',2);eq(e("monday('2026-12-31')"),'2026-12-28');
e("data.f['2027-01-01']=true");at('2027-01-01',3);eq(e("monday('2027-01-01')"),'2026-12-28');
e("data.f['2027-01-02']=true");at('2027-01-02',4);
const before=at('2027-01-04',0);eq(e("points('2027-01-03')"),14);eq(e("monday('2027-01-04')"),'2027-01-04');
e("data.f['2027-01-03']=true");at('2027-01-03',4);eq(at('2027-01-04',0),before);eq(e("keys(data.f).length"),5);eq(e("data.f['2026-12-28']"),true);
now='2027-01-04T12:00:00';e("go('home')");eq(get('app').innerHTML.includes('0/4 this week'),true);
console.log('PASS '+n+' cross-year assertions: Dec 31 2/4, Jan 1 3/4, Jan 2–3 4/4, Jan 4 0/4, no bonus or history loss; TZ='+process.env.TZ);
