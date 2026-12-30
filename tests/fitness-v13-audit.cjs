const fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
const nodes=new Map();
const ctx=vm.createContext({localStorage:{getItem:()=>null},document:{getElementById(id){if(!nodes.has(id))nodes.set(id,{addEventListener(){}});return nodes.get(id)}},console});
vm.runInContext(src,ctx);
function evaluate(code){return vm.runInContext(code,ctx)}
const one=(a,log,off=false,c=0)=>({a,log,off,c});
function sample(ex){return evaluate('data.ex='+JSON.stringify(ex)+';({level:level(0),trend:hint(0).match(/(?:Making|Losing|Maintaining) Gains|Building History/)?.[0],ring:ring(0,level(0)).match(/aria-label="([^"]+)"/)[1]})')}
const a=[40,60,80,100],b=[60,80,100,120],d1='2026-12-20',d2='2026-12-22',d3='2026-12-24';
console.log('Equal gains/loss same day',sample([one(a,{[d1]:60,[d2]:70}),one(b,{[d1]:100,[d2]:90})]));
console.log('Equal gains/loss different days',sample([one(a,{[d1]:60,[d2]:70}),one(b,{[d1]:100,[d3]:90})]));
console.log('Existing unchanged high, new low first result',sample([one(a,{[d1]:100,[d2]:100}),one(b,{[d3]:60})]));
console.log('At maximum still gaining',sample([one(a,{[d1]:105,[d2]:115})]));
const assert=require('node:assert/strict');
let count=0;
function close(actual,expected){assert.ok(Math.abs(actual-expected)<1e-8,actual+' != '+expected);count++}
function eq(actual,expected){assert.equal(actual,expected);count++}
function result(ex,expectedLevel,expectedTrend,expectedRing){const x=sample(ex);close(x.level,expectedLevel);eq(x.trend,expectedTrend);eq(x.ring,expectedRing)}
for(const [v,sc] of [[20,1],[40,1],[50,1.5],[60,2],[70,2.5],[80,3],[90,3.5],[100,4],[130,4]])close(evaluate('score('+JSON.stringify(one(a,{}))+','+v+')'),sc)
for(const [v,sc] of [[100,1],[80,1],[70,1.5],[60,2],[55,2.5],[50,3],[45,3.5],[40,4],[30,4]])close(evaluate('score('+JSON.stringify(one([80,60,50,40],{}))+','+v+')'),sc)
result([one(a,{[d1]:60,[d2]:70}),one(b,{[d1]:100,[d2]:90})],2.5,'Building History','50%');
result([one(a,{[d1]:60,[d2]:70}),one(b,{[d1]:100,[d3]:90})],2.5,'Building History','50%');
result([one(a,{[d1]:60,[d2]:75}),one(b,{[d1]:100,[d3]:95})],2.75,'Building History','75%');
result([one(a,{[d1]:60,[d2]:65}),one(b,{[d1]:100,[d3]:85})],2.25,'Building History','25%');
result([one(a,{[d1]:100,[d2]:100}),one(b,{[d3]:60})],2.5,'Building History','50%');
result([one(a,{[d1]:60}),one(b,{[d2]:100})],2.5,'Building History','50%');
result([one(a,{[d1]:60,[d2]:80}),one(b,{[d1]:120,[d2]:60},true)],3,'Building History','0%');
result([one(a,{[d1]:60,[d2]:80}),one(b,{})],3,'Building History','0%');
result([one(a,{[d1]:105,[d2]:115})],4,'Building History','100%');
result([one(a,{[d1]:115,[d2]:105})],4,'Building History','100%');
result([one(a,{[d1]:30,[d2]:35})],1,'Building History','0%');
result([one(a,{[d1]:35,[d2]:30})],1,'Building History','0%');
result([one(a,{[d1]:100,[d2]:60,[d3]:80})],3,'Building History','0%');
result([one(a,{[d3]:80,[d1]:100,[d2]:60})],3,'Building History','0%');
result([one(a,{[d1]:70,[d2]:70}),one([80,60,50,40],{[d1]:60,[d2]:60},false,1)],2.5,'Building History','50%');
result([one(a,{[d1]:60,[d2]:80}),one([80,60,50,40],{[d1]:50,[d3]:60})],2.5,'Building History','50%');
for(const [lv,progress] of [[1,0],[1.2,20],[1.5,50],[1.99,99],[2,0],[2.25,25],[2.5,50],[3,0],[3.75,75],[4,100]])close(evaluate('ringProgress('+lv+')'),progress)
eq(evaluate('ring(0,3.997).match(/aria-label="([^"]+)"/)[1]'),'99%');
eq(evaluate('ring(0,4).includes(\'stroke-dasharray="100 100"\')'),true);
eq(evaluate('ring(0,2).includes(\'stroke-dasharray="0 100"\')'),true);
eq(evaluate('Math.floor(stableLevel(2.9999999999999996))'),3);
eq(evaluate('data.ex=[];level(0)'),1);
// Focus: fixed 10-day target with 2 completed days gives 20% overall / 60% of the current level.
close(evaluate('data.days=10;data.start=day();data.f={[day()]:true};level(2)'),1.3);
close(evaluate('ringProgress(level(2))'),30);
eq(evaluate('percent(points())'),10);
console.log(count+' assertions passed');
const combinations=[
  [one(a,{[d1]:60,[d2]:70}),one(b,{[d1]:100,[d3]:90})],
  [one(a,{[d1]:60,[d2]:75}),one(b,{[d1]:100,[d3]:95})],
  [one(a,{[d1]:60,[d2]:65}),one(b,{[d1]:100,[d3]:85})]
];
for(const [j,ex] of combinations.entries()){
 const html=evaluate('data.ex='+JSON.stringify(ex)+';page="home";card(0)');
 const expected=['Building History','Building History','Building History'][j],p=[50,75,25][j];
 assert.ok(html.includes('Strength')&&html.includes('Level 2/4')&&html.includes(expected)&&html.includes('stroke-dasharray="'+p+' 100"'));
 console.log('Home card rendered:',expected,p+'%')
}
