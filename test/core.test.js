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

test('photo: NASA pictures with a copyright holder are skipped, other image hosts refused',async()=>{
  const photo=require('../lib/photo'),real=global.fetch;const img='https://apod.nasa.gov/apod/image/x.jpg';
  global.fetch=async u=>/apod-basic\?/.test(u)?{status:200,json:async()=>[{media_type:'image',url:img},{media_type:'image',copyright:'Someone',url:'https://apod.nasa.gov/apod/image/c.jpg'},{media_type:'image',url:'https://evil.example/x.jpg'}]}
    :{ok:true,status:200,headers:new Map([['content-type','image/jpeg']]),arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer};
  try{await store.del('ph:nasa::'+new Date(Date.now()+19800000).toISOString().slice(0,10));const p=await photo.get({src:'nasa'},1179,2556);
    assert.match(p.href,/^data:image\/jpeg;base64,/);assert.match(p.credit,/^NASA APOD/);}finally{global.fetch=real}});

test('photo: a failed pick is not retried straight away',async()=>{
  const photo=require('../lib/photo'),real=global.fetch;let calls=0;global.fetch=async()=>{calls++;throw new Error('down')};
  try{await store.del('ph:unsplash:ocean:'+new Date(Date.now()+19800000).toISOString().slice(0,10));process.env.UNSPLASH_KEY='k';
    await assert.rejects(photo.get({src:'unsplash',theme:'ocean'},1179,2556));await assert.rejects(photo.get({src:'unsplash',theme:'ocean'},1179,2556));
    assert.strictEqual(calls,1);}finally{global.fetch=real;delete process.env.UNSPLASH_KEY}});
