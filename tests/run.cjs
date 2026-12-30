const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');let total=0;
for(const file of fs.readdirSync(__dirname).filter(f=>f.startsWith('fitness-')&&f.endsWith('.cjs')).sort()){
 console.log('\n=== '+file+' ===');const r=spawnSync(process.execPath,[path.join(__dirname,file)],{cwd:root,encoding:'utf8'});process.stdout.write(r.stdout||'');process.stderr.write(r.stderr||'');if(r.status!==0)process.exit(r.status||1);
 const result=(r.stdout||'').match(/(?:PASS\s+(\d+)|\b(\d+) assertions passed)/);if(result)total+=Number(result[1]||result[2]);
}
console.log('\nTotal assertions reported: '+total);
