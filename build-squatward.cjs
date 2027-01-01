const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const fixture = JSON.parse(fs.readFileSync(path.join(root, 'demo/Squatward-demo.json'), 'utf8'));
const seed = JSON.stringify(fixture).replace(/</g, '\\u003c');
const seedScript = `<script>
(()=>{const key='fitness-demo-squatward-v1';
if(sessionStorage.getItem(key))return;
const original=${seed};
const now=new Date(),today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
const delta=Math.floor((Date.parse(today)-Date.parse('2026-12-29'))/604800000)*7;
const iso=s=>typeof s==='string'&&/^\\d{4}-\\d{2}-\\d{2}$/.test(s)?new Date(Date.parse(s)+delta*86400000).toISOString().slice(0,10):s;
const shift=x=>Array.isArray(x)?x.map(shift):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[iso(k),shift(v)])):iso(x);
const d=shift(original); d.status=1;d.moodVersion=2;d.hideBuckDev=true;d.pic='data:image/jpeg;base64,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';
d.f[today]=true;
const failStart=new Date(Date.parse(today)-199*86400000).toISOString().slice(0,10),failed={};
for(let i=0;i<200;i++){const k=new Date(Date.parse(failStart)+i*86400000).toISOString().slice(0,10);failed[k]=false;}
d.habits=[{start:failStart,days:365,f:failed,focusTask:'Avoid the Yellow Sponge',focusFrequencyHistory:{[failStart]:7},focusNewStart:true}];
sessionStorage.setItem(key,JSON.stringify(d));})();
</script>`;
let demo=source.replace(/localStorage/g,'sessionStorage').replaceAll('fitness-local-v1','fitness-demo-squatward-v1')
.replace('<title>Fitness</title>','<title>Squatward · Fitness demo</title>')
.replace('<link rel="manifest" href="fitness.webmanifest">','')
.replace('href="icon.png"','href="../app/icon.png"')
.replace('href="./LICENSE"','href="../app/LICENSE"')
.replace(/if\(location\.protocol==='https:'&&'serviceWorker'in navigator\)navigator\.serviceWorker\.register\('\.\/sw\.js',\{updateViaCache:'none'\}\)\.catch\(\(\)=>\{\}\)/,'')
.replace('<main id="app"></main>', '<aside class="demoNote"><span>DEMO · 3 YEARS OF SAMPLE DATA</span><a href="../app/">Your app ›</a></aside><main id="app"></main>')
.replace('</style>',' .demoNote{box-sizing:border-box;max-width:455px;margin:auto;padding:8px 18px;font:600 10px/1.3 system-ui;letter-spacing:.045em;display:flex;justify-content:space-between;align-items:center;color:#aba9c1;background:#151624;border-bottom:1px solid #303143}.demoNote a{color:#ada1ff;text-decoration:none;padding:7px 0;white-space:nowrap}</style>')
.replace('<aside class="demoNote">',seedScript+'<aside class="demoNote">');
if(/localStorage|serviceWorker\.register|rel="manifest"/.test(demo))throw Error('Demo isolation failed');
fs.mkdirSync(path.join(root,'dist/squatward'),{recursive:true});
fs.writeFileSync(path.join(root,'dist/squatward/index.html'),demo);
// Landing screenshot is a real captured example with the daily check-ins completed.
const landingPath=path.join(root,'dist/index.html');
const landing=fs.readFileSync(landingPath,'utf8')
.replace(/src="data:image\/jpeg;base64,[^"]+"/,'src="./squatward-dashboard.jpg"')
.replace('width="455" height="868"','width="455" height="1011"')
.replace('<figcaption>Example profile with demo data</figcaption>','<figcaption style="max-width:310px;width:100%;margin-top:16px;text-align:center"><p style="color:var(--muted);font-size:14px;line-height:1.45;margin:0 6px 10px">See what three years of progress look like in a fully loaded profile.</p><a href="./squatward/" style="display:flex;align-items:center;justify-content:center;min-height:44px;padding:8px 14px;border:1px solid var(--cyan);border-radius:11px;background:rgba(98,217,237,.08);color:var(--cyan);font-size:15px;font-weight:700;text-decoration:none">Explore Squatward’s demo →</a></figcaption>');
if(!landing.includes('src="./squatward-dashboard.jpg"')||!landing.includes('href="./squatward/"'))throw Error('Landing demo link not added');
fs.writeFileSync(landingPath,landing);
fs.copyFileSync(path.join(root,'squatward-dashboard.jpg'),path.join(root,'dist/squatward-dashboard.jpg'));
