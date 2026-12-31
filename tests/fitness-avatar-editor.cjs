const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0].split('render();check();setInterval')[0];
let persisted=new Map(),nodes=new Map(),count=0,fail=false,draws=[],notes=[],decodeWait=null,exportedBlob=null,exportName=null;
const result='data:image/jpeg;base64,YWJj',original='data:image/jpeg;base64,b3JpZ2luYWw=',get=id=>{
 if(!nodes.has(id))nodes.set(id,{value:'',checked:false,dataset:{min:''},style:{setProperty(){}},addEventListener(){},classList:{add(){}},scrollIntoView(){},dispatchEvent(){},width:528,height:528,getContext(){return {clearRect(){},fillRect(){},drawImage(...args){draws.push(args)}}}});
 return nodes.get(id)
};
const cv=()=>({width:0,height:0,getContext(){return {clearRect(){},fillRect(){},drawImage(...args){draws.push(args)}}},toDataURL(){return this.width===180&&this.height===180?result:original}});
function Image(){this.width=400;this.height=200;Object.defineProperty(this,'src',{set(v){if(v===original){this.width=300;this.height=900}queueMicrotask(()=>this.onload?.())}})}
const ctx=vm.createContext({localStorage:{getItem:k=>persisted.get(k)||null,setItem:(k,v)=>{if(fail)throw Error('Storage full');persisted.set(k,v)}},document:{getElementById:get,documentElement:{},hidden:false,createElement:n=>n==='canvas'?cv():{click(){exportName=this.download}}},window:{scrollTo(){},scrollY:0},console,alert:t=>notes.push(t),confirm:()=>true,clearTimeout(){},setTimeout(){},Image,createImageBitmap:async file=>file.wait?new Promise(r=>decodeWait=r):file.bad?Promise.reject(Error()):{width:file.w||400,height:file.h||200,close(){}},URL:{createObjectURL(blob){if(!(blob instanceof Blob))throw Error('invalid image');exportedBlob=blob;return 'blob:synthetic-backup'},revokeObjectURL(){}},Blob,Event:function(){}});
vm.runInContext(src,ctx);
const e=s=>vm.runInContext(s,ctx),eq=(a,b)=>{assert.equal(a,b);count++},ok=x=>{assert.ok(x);count++},markup=()=>get('app').innerHTML;
(async()=>{
 e('go("home")');ok(markup().includes("openAvatar('home')"));ok(markup().includes('aria-label="Edit avatar"'));ok(markup().includes("go('profile')"));
 e('go("profile")');ok(markup().includes("openAvatar('profile')"));ok(!markup().includes('id="pic"'));ok(!markup().includes('Remove photo'));
 const snap=e('JSON.stringify(data)');e('openAvatar("profile")');await new Promise(r=>setImmediate(r));eq(e('page'),'avatar');ok(markup().includes('avatarCanvas'));ok(markup().includes('Zoom avatar'));
 eq(e('JSON.stringify(data)'),snap);eq(e('avatarDraft.crop.side'),200);eq(e('avatarDraft.crop.cx'),200);e('zoomAvatar(2)');eq(e('avatarDraft.crop.side'),100);
 e('adjustAvatar(2,-100,999)');eq(e('avatarDraft.crop.cx'),50);eq(e('avatarDraft.crop.cy'),150);
 e('resetAvatarCrop()');eq(e('avatarDraft.crop.cx'),200);eq(e('avatarDraft.crop.cy'),100);
 e('cancelAvatar()');eq(e('page'),'profile');eq(e('JSON.stringify(data)'),snap);eq(e('avatarDraft'),null);
 e('openAvatar("home")');await new Promise(r=>setImmediate(r));ctx.newFile={w:300,h:900};await e('loadAvatar(newFile)');eq(e('avatarDraft.crop.side'),300);eq(e('avatarDraft.crop.cy'),450);eq(e('JSON.stringify(data)'),snap);
 ctx.pointer=(id,x,y)=>({pointerId:id,clientX:x,clientY:y,preventDefault(){},currentTarget:{setPointerCapture(){},getBoundingClientRect(){return {width:264,left:0,top:0}}}});
 e('avatarPointerDown(pointer(1,132,132));avatarPointerMove(pointer(1,132,66));avatarPointerUp(pointer(1,132,66))');eq(e('avatarDraft.crop.cy'),525);
 e('avatarPointerDown(pointer(1,66,132));avatarPointerDown(pointer(2,198,132));avatarPointerMove(pointer(1,0,132));avatarPointerMove(pointer(2,264,132));avatarPointerUp(pointer(1,0,132));avatarPointerUp(pointer(2,264,132))');eq(e('avatarDraft.crop.z'),2);eq(e('avatarDraft.pointers.size'),0);
 e('zoomAvatar(3)');e('adjustAvatar(3,120,800)');e('saveAvatar()');eq(e('data.pic'),result);eq(e('page'),'home');eq(e('validBackup(data)'),true);eq(draws.at(-1)[1],70);eq(draws.at(-1)[2],750);eq(draws.at(-1)[3],100);eq(draws.at(-1)[7],180);
 let saved=e('JSON.stringify(data)');eq(persisted.get('fitness-local-v1'),saved);
 eq(e('data.picSource'),original);eq(e('data.picCrop.z'),3);eq(e('data.picCrop.x'),.4);eq(e('data.picCrop.y'),800/900);
 // Reopen from saved data (as after a full app reload), not the 180px thumbnail.
 e('data=JSON.parse(localStorage.getItem(key));openAvatar("home")');await new Promise(r=>setImmediate(r));
 eq(e('avatarDraft.img.width'),300);eq(e('avatarDraft.img.height'),900);eq(e('avatarDraft.crop.z'),3);eq(e('avatarDraft.crop.cy'),800);eq(e('avatarDraft.crop.cx'),120);
 // Exercise the real Download backup and Restore backup handlers, not just validation.
 e('cancelAvatar();backup()');ok(/^Fitness-.*\.json$/.test(exportName));const exported=await exportedBlob.text();eq(exported,saved);
 const photoBackup=JSON.parse(exported);eq(photoBackup.pic,result);eq(photoBackup.picSource,original);eq(photoBackup.picCrop.z,3);
 e('openAvatar("home")');await new Promise(r=>setImmediate(r));e('removePic();saveAvatar()');eq(e('data.pic'),'' );
 ctx.restoreFile={files:[{text:async()=>exported}]};await e('restore(restoreFile)');eq(e('JSON.stringify(data)'),saved);
 e('openAvatar("home")');await new Promise(r=>setImmediate(r));eq(e('avatarDraft.img.height'),900);eq(e('avatarDraft.crop.z'),3);eq(e('avatarDraft.crop.cy'),800);eq(e('avatarDraft.crop.cx'),120);
 e('resetAvatarCrop()');eq(e('avatarDraft.crop.z'),1);eq(e('avatarDraft.crop.cy'),450);eq(e('avatarDraft.crop.side'),300);
 eq(e('JSON.stringify(data)'),saved);e('saveAvatar()');eq(e('data.picSource'),original);eq(e('data.picCrop.z'),1);eq(e('data.picCrop.y'),.5);eq(e('data.picCrop.x'),.5);eq(draws.at(-1)[1],0);eq(draws.at(-1)[2],300);eq(draws.at(-1)[3],300);
 saved=e('JSON.stringify(data)');ok(e('validBackup(JSON.parse(localStorage.getItem(key)))'));ok(!e('validBackup({...data,picCrop:{z:12,x:1,y:0}})'));ok(!e('validBackup({...data,picSource:"https://example.com/image.jpg"})'));ok(!e('validBackup({...data,pic:""})'));
 e('openAvatar("home")');await new Promise(r=>setImmediate(r));e('zoomAvatar(2)');fail=true;e('saveAvatar()');eq(e('JSON.stringify(data)'),saved);fail=false;e('cancelAvatar()');
 
 e('openAvatar("home")');await new Promise(r=>setImmediate(r));e('removePic()');eq(e('data.pic'),result);ok(markup().includes('avatarPlaceholder'));e('cancelAvatar()');eq(e('JSON.stringify(data)'),saved);
 e('openAvatar("home")');await new Promise(r=>setImmediate(r));e('removePic()');fail=true;e('saveAvatar()');eq(e('data.pic'),result);eq(e('page'),'avatar');fail=false;e('saveAvatar()');eq(e('data.pic'),'');eq(e('data.picSource'),undefined);eq(e('data.picCrop'),undefined);eq(e('page'),'home');
 e('backup()');const cleanBackup=JSON.parse(await exportedBlob.text());eq(cleanBackup.pic,'');ok(!Object.hasOwn(cleanBackup,'picSource'));ok(!Object.hasOwn(cleanBackup,'picCrop'));ok(e('validBackup(data)'));

 e('openAvatar("home")');ok(markup().includes('Choose photo'));ctx.invalid={bad:true};await e('loadAvatar(invalid)');ok(markup().includes('Could not open this image'));eq(e('data.pic'),'');ok(!e('avatarDraft.busy'));
 ctx.delayed={wait:true};const wait=e('loadAvatar(delayed)');e('cancelAvatar()');decodeWait({width:100,height:100,close(){}});await wait;eq(e('data.pic'),'');eq(e('page'),'home');eq(e('avatarDraft'),null);
 e("setVisible('photo',false);go('profile')");ok(markup().includes("openAvatar('profile')"));e('openAvatar("profile")');ok(markup().includes('Choose photo'));e('cancelAvatar()');eq(e('page'),'profile');eq(e('shown("photo")'),false);
 for(const [w,h] of [[100,900],[900,100],[500,500]])for(const z of [1,1.25,2,4,10])for(const x of [-10,w/2,w+10])for(const y of [-10,h/2,h+10]){
 const q=e('avatarCrop('+[w,h,z,x,y].join(',')+')');ok(q.cx-q.side/2>=-1e-8);ok(q.cy-q.side/2>=-1e-8);ok(q.cx+q.side/2<=w+1e-8);ok(q.cy+q.side/2<=h+1e-8)
 }
 console.log('PASS '+count+' avatar editor navigation, crop bounds, save/cancel, remove, errors, delayed file, visibility and backup assertions');
})().catch(err=>{console.error(err);process.exit(1)});
