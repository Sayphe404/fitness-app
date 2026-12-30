const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const htmlSource=fs.readFileSync('index.html','utf8'),src=htmlSource.split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let persisted=new Map(),count=0,alerts=[];const nodes=new Map();
const get=id=>{if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){}},addEventListener(){},classList:{add(){},remove(){}},scrollIntoView(){},dispatchEvent(){}});return nodes.get(id)};
const ctx=vm.createContext({localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>persisted.set(k,v)},document:{getElementById:get,documentElement:{},hidden:false},window:{scrollTo(){},scrollY:0},console,alert:t=>alerts.push(t),confirm:()=>true,clearTimeout(){},setTimeout(){},URL,Blob,Event:function(){}});
vm.runInContext(src,ctx);const e=c=>vm.runInContext(c,ctx),ok=x=>{assert.ok(x);count++},eq=(a,b)=>{assert.equal(a,b);count++},h=()=>get('app').innerHTML;
function hasExample(id,v){ok(new RegExp('id="'+id+'"[^>]*value=""[^>]*placeholder="e.g. '+v+'"').test(h()))}
(async()=>{
 e('go("home")');const mood=e('choiceField("mood","Mood",statusList(),2)');ok(mood.includes('aria-labelledby="moodLabel moodValue"'));ok(mood.includes('Couch Potato'));ok(!mood.includes('<svg'));ok(e('choiceField("food","Food",["A","B"],1)').includes('<svg'));
 e('newC=0;go("edit",-1)');hasExample('exname','Bench Press');hasExample('repScheme','3 × 12');hasExample('unit','kg or reps');for(const [j,v] of [40,60,80,100].entries())hasExample('a'+j,v);
 ok(h().includes('Level 1 is your starting point, Level 4 your personal goal'));await e('submitForm()');eq(e('data.ex.length'),0);
 get('unit').value='reps';e('updateGoalFields()');eq(get('a0').placeholder,'e.g. 5');eq(get('a3').placeholder,'e.g. 20');eq(e('data.ex.length'),0);
 e('go("cat",0);newC=1;go("edit",-1)');hasExample('exname','5 km Run');hasExample('unit','minutes or km');get('unit').value='minutes';e('updateGoalFields()');let goal=get('goalFields').innerHTML;for(const [j,v] of [40,35,30,25].entries()){ok(goal.includes('id="a'+j+'Min" type="number" value=""'));ok(goal.includes('placeholder="e.g. '+v+'"'))};ok(goal.includes('placeholder="e.g. 0"'));
 e('go("bodyEntry")');hasExample('w','82.4');hasExample('fat','18.5');await e('submitForm()');eq(e('keys(data.body).length'),0);
 console.log('PASS '+count+' Mood chevron, accessible control, exercise and timed goal placeholders, non-prefill, and measurement examples assertions');
})().catch(err=>{console.error(err);process.exit(1)});
