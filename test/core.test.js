// Run with: npm test. Uses a throwaway local store file and stub provider replies; never touches real storage.
const test=require('node:test'),assert=require('node:assert'),os=require('os'),path=require('path'),fs=require('fs');
process.env.ENC_KEY='test-key';delete process.env.BLOB_READ_WRITE_TOKEN;
process.env.LOCAL_STORE=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'sw-')),'store.json');
const store=require('../lib/store'),{enc,dec,sha}=require('../lib/crypto'),getData=require('../lib/data'),{cleanCfg}=require('../lib/util');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const whoopRec=id=>({id,eh:sha('E'),cfg:{goal:{name:'G'},integ:{whoop:true},cards:[]},sec:enc({whoop:{cid:'c',secret:'s',rt:'R1'}})});
global.fetch=async u=>{await wait(100);return{ok:true,status:200,json:async()=>(/token/.test(u)?{access_token:'a',refresh_token:'R2',expires_in:3600}:{records:[]})}};

test('a setup deleted during a token refresh stays deleted',async()=>{
  await store.set('u:D',whoopRec('D'));const render=getData(await store.get('u:D'));await wait(20);
  await store.del('u:D');await render;assert.strictEqual(await store.get('u:D'),null);});

test('a renewed refresh token is still saved',async()=>{
  await store.set('u:K',whoopRec('K'));await getData(await store.get('u:K'));
  assert.strictEqual(dec((await store.get('u:K')).sec).whoop.rt,'R2');});

test('hand-logged km: Sunday counts as last week, Monday as this week (IST)',async()=>{
  const real=Date.now;Date.now=()=>Date.parse('2026-12-13T19:00:00Z');// Monday 14 Dec, 00:30 IST
  try{const d=await getData({id:'M',cfg:{integ:{manual:true},cards:[]},sec:'',log:{'2026-12-13':{run:5},'2026-12-14':{run:3}}});
    assert.strictEqual(d.by.run.week,3);assert.strictEqual(d.by.run.lastWeek,5);}finally{Date.now=real}});

test('cleanCfg clamps a huge phone size and unknown looks',()=>{
  const c=cleanCfg({phone:'9999x9999',look:'nope'});const [w,h]=c.phone.split('x').map(Number);
  assert.ok(w*h<=12e6&&w<=4000&&h<=6000);assert.strictEqual(c.look,'grid');});

test('trained-days grid: only days with km count, streak runs back from today',async()=>{
  const {svg}=require('../lib/render');const now=Date.parse('2026-12-16T06:00:00Z');const real=Date.now;Date.now=()=>now;
  try{const d=await getData({id:'S',cfg:{integ:{manual:true},cards:[]},sec:'',log:{'2026-12-16':{run:3},'2026-12-15':{ride:20},'2026-12-14':{run:0},'2026-12-13':{swim:1}}});
    assert.deepStrictEqual(d.days.sort(),['2026-12-13','2026-12-15','2026-12-16']);
    const s=svg(cleanCfg({fill:'trained',goal:{name:'G',date:'2027-01-31',start:'2026-12-10'}}),d,new Date(now));
    assert.match(s,/STREAK 2 DAYS/);assert.match(s,/3 OF 7 DAYS TRAINED/);}finally{Date.now=real}});

test('photo: NASA pictures come from the image library, and other hosts are refused',async()=>{
  const photo=require('../lib/photo'),real=global.fetch,img='https://images-assets.nasa.gov/image/PIA1/PIA1~orig.jpg';
  global.fetch=async u=>/\/search\?/.test(u)?{status:200,json:async()=>({collection:{items:[{href:'https://images-api.nasa.gov/asset/PIA1',data:[{title:'A nebula'}]}]}})}
    :/\/asset\/PIA1$/.test(u)?{ok:true,status:200,json:async()=>[img,'https://images-assets.nasa.gov/image/PIA1/metadata.json']}
    :{ok:true,status:200,url:String(u),headers:new Map([['content-type','image/jpeg']]),arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer};
  try{await store.del('ph:nasa::'+new Date(Date.now()+19800000).toISOString().slice(0,10));const p=await photo.get({src:'nasa'},1179,2556);
    assert.match(p.href,/^data:image\/jpeg;base64,/);assert.match(p.credit,/^NASA/);}finally{global.fetch=real}});

test('photo: Openverse pictures on an unknown host are refused',async()=>{
  const photo=require('../lib/photo'),real=global.fetch,img='https://upload.wikimedia.org/wikipedia/commons/x.jpg';
  global.fetch=async u=>/api\.openverse\.org\/v1\/images/.test(u)?{status:200,json:async()=>({results:[{url:'https://evil.example/x.jpg',width:2000,height:3000},{url:img,width:2000,height:3000,creator:'A Person',license:'cc0'}]})}
    :{ok:true,status:200,url:String(u),headers:new Map([['content-type','image/jpeg']]),arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer};
  try{await store.del('ph:openverse:forest:'+new Date(Date.now()+19800000).toISOString().slice(0,10));const p=await photo.get({src:'openverse',theme:'forest'},1179,2556);
    assert.match(p.href,/^data:image\/jpeg;base64,/);assert.match(p.credit,/Openverse/);}finally{global.fetch=real}});

test('photo: a failed pick is not retried straight away',async()=>{
  const photo=require('../lib/photo'),real=global.fetch;let calls=0;global.fetch=async()=>{calls++;throw new Error('down')};
  try{await store.del('ph:openverse:ocean:'+new Date(Date.now()+19800000).toISOString().slice(0,10));
    await assert.rejects(photo.get({src:'openverse',theme:'ocean'},1179,2556));await assert.rejects(photo.get({src:'openverse',theme:'ocean'},1179,2556));
    assert.strictEqual(calls,1);}finally{global.fetch=real}});

test('photo: an allowed image host that redirects elsewhere is refused',async()=>{
  const photo=require('../lib/photo'),real=global.fetch,img='https://images-assets.nasa.gov/image/PIA2/PIA2~orig.jpg';
  global.fetch=async u=>/\/search\?/.test(u)?{status:200,json:async()=>({collection:{items:[{href:'https://images-api.nasa.gov/asset/PIA2',data:[{title:'x'}]}]}})}
    :/\/asset\/PIA2$/.test(u)?{ok:true,status:200,json:async()=>[img]}
    :{ok:true,status:200,url:'http://169.254.169.254/latest/meta-data',headers:new Map([['content-type','image/jpeg']]),arrayBuffer:async()=>new Uint8Array([1]).buffer};
  try{await store.del('ph:nasa::'+new Date(Date.now()+19800000).toISOString().slice(0,10));await store.del('phf:ph:nasa::'+new Date(Date.now()+19800000).toISOString().slice(0,10));
    await assert.rejects(photo.get({src:'nasa'},1179,2556),/redirected off the allowed hosts|no picture/);}finally{global.fetch=real}});

test('Eddington card: E days of at least E km this year, and what the next one needs',()=>{
  const {svg}=require('../lib/render'),{cleanCfg}=require('../lib/util');
  const ride={'2026-03-01':5,'2026-03-02':4,'2026-03-03':4,'2026-03-04':3,'2026-03-05':9,'2025-12-30':50};// last year's 50 km does not count
  const s=svg(cleanCfg({integ:{strava:true},cards:[{t:'edd',sport:'ride'}]}),{connected:true,dk:{run:{},ride,swim:{}},days:[],env:{}},new Date('2026-12-22T03:00:00Z'));
  assert.match(s,/E = 4/);assert.match(s,/3 MORE DAYS OF 5\+ KM/);});

test('check-in: done lights today on the grid, undone clears it, restart bumps the attempt and needs the edit key',async()=>{
  const log=require('../lib/acct/log'),call=async b=>{let out;const res={setHeader(){},end(x){out=JSON.parse(x)}};await log({method:'POST',headers:{},socket:{},body:b},res);return [res.statusCode,out]};
  await store.set('u:K',{id:'K',eh:sha('E'),cfg:{goal:{name:'75 Hard',start:'2026-01-05',days:75},integ:{},cards:[]}});
  assert.strictEqual((await call({id:'K',edit:'wrong',op:'done'}))[0],403);
  let [,r]=await call({id:'K',edit:'E',op:'done'});assert.strictEqual(r.done,true);
  assert.ok((await getData(await store.get('u:K'))).days.includes(r.today));
  [,r]=await call({id:'K',edit:'E',op:'undone'});assert.strictEqual(r.done,false);
  [,r]=await call({id:'K',edit:'E',op:'restart'});assert.strictEqual(r.attempt,2);assert.strictEqual(r.goal.start,r.today);
  assert.strictEqual(cleanCfg((await store.get('u:K')).cfg).attempt,2);});

test('check-in: a daily list is ticked for one day only, a changed list is never ticked wrongly, the grid switch is saved',async()=>{
  const log=require('../lib/acct/log'),{svg}=require('../lib/render'),call=async b=>{let out;const res={setHeader(){},end(x){out=JSON.parse(x)}};await log({method:'POST',headers:{},socket:{},body:Object.assign({id:'L',edit:'E'},b)},res);return [res.statusCode,out]};
  const cfg=cleanCfg({goal:{name:'G'},cards:[{t:'list',daily:true,items:[{text:'Read'}]},{t:'list',items:[{text:'Once'}]}]});
  await store.set('u:L',{id:'L',eh:sha('E'),cfg});
  assert.strictEqual((await call({op:'tick',card:0,item:0,text:'Other',on:true}))[0],409);
  assert.strictEqual((await call({op:'tick',card:9,item:0,text:'Read',on:true}))[0],409);
  await call({op:'tick',card:1,item:0,text:'Once',on:true});
  let [,r]=await call({op:'tick',card:0,item:0,text:'Read',on:true});assert.ok(r.lists.every(l=>l.items[0].on));
  const saved=cleanCfg((await store.get('u:L')).cfg),done=n=>(svg(saved,{days:[],env:{}},new Date(Date.now()+n*864e5)).match(/1\/1 DONE/g)||[]).length;
  assert.strictEqual(done(0),2);assert.strictEqual(done(1),1);// next day only the one-off list stays ticked
  [,r]=await call({op:'fill'});assert.strictEqual(r.fill,'trained');
  const y=r.last7[5].date;[,r]=await call({op:'done',date:y});assert.strictEqual(r.streak,1);assert.strictEqual(r.last7[5].done,true);});

test('login: right password opens the setup, nothing else does, and links keep working',async()=>{
  const A=n=>require('../lib/acct/'+n),call=async(n,b)=>{let out;const res={setHeader(){},end(x){out=JSON.parse(x)}};await A(n)({method:'POST',headers:{'x-real-ip':'t'+Math.random()},socket:{},body:b},res);return [res.statusCode,out]};
  const code='AAAAABBBBBCCCCCDDDDD',mk=(id,x)=>store.set('u:'+id,Object.assign({id,eh:sha('E'+id),cfg:{goal:{name:'G'},cards:[]},sec:''},x));
  await mk('LA',{rch:sha(code)});await store.set('rc:'+sha(code),{id:'LA'});await mk('LB');
  const set=(id,edit,user,pass)=>call('login',{id,edit,user,pass}),P='correct horse 9';
  assert.strictEqual((await set('LA','wrong','sam',P))[0],403);assert.strictEqual((await set('LA','ELA','sam','short'))[0],400);
  assert.strictEqual((await set('LA','ELA','Sam',P))[0],200);assert.strictEqual((await set('LB','ELB','sam',P))[0],409);
  assert.deepStrictEqual((await call('login',{user:'SAM',pass:P}))[1],{id:'LA',edit:'ELA'});
  assert.ok(!JSON.stringify(await store.get('lg:sam')).includes(P)&&!JSON.stringify(await store.get('lg:sam')).includes('ELA'));
  assert.strictEqual((await call('login',{user:'nobody',pass:P}))[0],403);
  await set('LA','ELA','sam2',P);assert.strictEqual((await call('login',{user:'sam',pass:P}))[0],403);// renamed: the old name is free
  for(let i=0;i<10;i++)assert.strictEqual((await call('login',{user:'sam2',pass:'nope nope '+i}))[0],403);
  assert.strictEqual((await call('login',{user:'sam2',pass:P}))[0],429);
  const [,r]=await call('recover',{code});assert.ok(r.edit);assert.strictEqual(await store.get('lg:sam2'),null);// recovery ends old access
  await set('LA',r.edit,'sam2',P);assert.strictEqual((await call('login',{user:'sam2',pass:P}))[1].edit,r.edit);
  await call('delete',{id:'LA',edit:r.edit});assert.strictEqual((await call('login',{user:'sam2',pass:P}))[0],403);assert.strictEqual(await store.get('lg:sam2'),null);});

test('a sourced quote stays the same all day',()=>{const {svg}=require('../lib/render');const c=cleanCfg({goal:{name:'G'},cards:[{t:'quote',tone:'any'}]}),at=h=>svg(c,{days:[],env:{}},new Date('2026-12-15T'+h+':00:00Z'));
  assert.strictEqual(at('01'),at('16'));assert.notStrictEqual(at('01').match(/\u201c[^<]*/)[0],svg(c,{days:[],env:{}},new Date('2026-12-16T01:00:00Z')).match(/\u201c[^<]*/)[0]);});

test('photo: a Pinterest board link is read safely, one pin a day, nothing stored',async()=>{
  const photo=require('../lib/photo'),b=photo.board,real=global.fetch;
  for(const x of ['https://www.pinterest.com/nasa/earth/','https://in.pinterest.com/nasa/earth/?invite=1','pinterest.co.uk/nasa/earth','nasa/earth'])assert.strictEqual(b(x),'nasa/earth');
  assert.strictEqual(b('https://www.pinterest.com/nasa/'),'nasa/feed');assert.strictEqual(b('nasa/_saved/'),'nasa/feed');
  for(const x of ['','https://pin.it/abc123','https://evil.example/nasa/earth','https://www.pinterest.com/pin/123/','https://pinterest.com@evil.example/x','nasa/..%2f..','http://169.254.169.254/x',null,{}])assert.strictEqual(b(x),'',String(x));
  assert.deepStrictEqual(cleanCfg({look:'photo',photo:{src:'pinterest',theme:'https://www.pinterest.com/nasa/earth/'}}).photo,{src:'pinterest',theme:'nasa/earth'});
  const seen=[],before=fs.readFileSync(process.env.LOCAL_STORE,'utf8');
  global.fetch=async u=>{seen.push(String(u));return /\.rss$/.test(u)?{ok:true,status:200,text:async()=>['aa/1.jpg','bb/2.jpg','cc/3.jpg'].map(p=>'&lt;img src=&quot;https://i.pinimg.com/236x/'+p+'&quot;&gt;').join('')}
    :/1200x/.test(u)?{ok:false,status:403,url:String(u),headers:new Map()}:{ok:true,status:200,url:String(u),headers:new Map([['content-type','image/jpeg']]),arrayBuffer:async()=>new Uint8Array([1]).buffer}};
  try{const p=await photo.get({src:'pinterest',theme:'nasa/earth'},1179,2556);assert.match(p.href,/^data:image\/jpeg/);assert.strictEqual(p.credit,'Pinterest \u00b7 nasa/earth');
    assert.strictEqual(seen[0],'https://www.pinterest.com/nasa/earth.rss');assert.ok(seen.every(u=>/^https:\/\/(www\.pinterest\.com|i\.pinimg\.com)\//.test(u)));
    await assert.rejects(photo.get({src:'pinterest',theme:'https://evil.example/a/b'},1179,2556));
    assert.strictEqual(fs.readFileSync(process.env.LOCAL_STORE,'utf8'),before);}finally{global.fetch=real}});
