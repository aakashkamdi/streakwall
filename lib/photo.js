// Daily photo backdrop for the Photo look. Only sources that allow this use:
//  - NASA Image and Video Library: NASA's own pictures, which NASA says are generally not subject to copyright in the
//    United States, used with NASA named as the source on the wallpaper.
//  - Openverse, asked only for CC0 and public-domain-mark pictures: no conditions attached, and the photographer is
//    named on the wallpaper anyway.
//  - The Met and the Art Institute of Chicago: their open-access pictures, which both museums publish as CC0, with the
//    museum and the artist named on the wallpaper.
// One pick per source and theme per IST day, shared by everyone. The image is fetched at the screen's own size where the
// source can resize; NASA and Openverse pictures are cropped to fill. Hosts are fixed, so nothing here fetches a user's URL.
const store=require('./store');
const THEMES={mountains:'mountains',ocean:'ocean',city:'city at night',forest:'forest',desert:'desert',minimal:'minimal texture',running:'running track'};
const NASA=process.env.NASA_TEST_BASE||'https://images-api.nasa.gov',OV=process.env.OPENVERSE_TEST_BASE||'https://api.openverse.org',
  MET=process.env.MET_TEST_BASE||'https://collectionapi.metmuseum.org',ART=process.env.ARTIC_TEST_BASE||'https://api.artic.edu';
const day=(o=0)=>new Date(Date.now()+19800000-o*864e5).toISOString().slice(0,10);
const host=u=>{try{return new URL(u).hostname}catch{return ''}};
const IMG_HOSTS=['images-assets.nasa.gov','upload.wikimedia.org','cdn.stocksnap.io','live.staticflickr.com','images.metmuseum.org','www.artic.edu'];
const T=4000;
// Wikimedia rate limits clients without one; both sources are happy to be told who is asking.
const UA='Streakwall/1.0 (+https://streakwall.vercel.app)';
const NASA_Q=['earth from space','nebula','aurora','moon','saturn','milky way'];
async function pickNasa(){
  const q=NASA_Q[Math.floor(Math.random()*NASA_Q.length)];
  const r=await fetch(`${NASA}/search?${new URLSearchParams({media_type:'image',q,page_size:'20'})}`,{signal:AbortSignal.timeout(T)});
  const j=await r.json();const items=(j&&j.collection&&j.collection.items)||[];
  for(const it of items.slice(0,5)){
    if(!it||!it.href)continue;
    const c=await fetch(it.href,{signal:AbortSignal.timeout(T)}).catch(()=>null);if(!c||!c.ok)continue;
    const a=await c.json().catch(()=>[]);const list=Array.isArray(a)?a:[];
    const u=list.find(x=>/~orig\.jpg$/.test(x))||list.find(x=>/~large\.jpg$/.test(x))||list.find(x=>/~medium\.jpg$/.test(x));
    if(u&&IMG_HOSTS.includes(host(u)))return{u:u.replace(/^http:/,'https:'),c:'NASA · '+String((it.data&&it.data[0]&&it.data[0].title)||'').slice(0,40)};
  }
  throw new Error('nasa: no picture');}
async function pickOpenverse(theme,W,H){
  const r=await fetch(`${OV}/v1/images/?${new URLSearchParams({q:THEMES[theme],license:'cc0,pdm',orientation:H>=W?'portrait':'landscape',size:'large',page_size:'20'})}`,{headers:{'user-agent':UA},signal:AbortSignal.timeout(T)});
  const j=await r.json();const items=(j&&j.results)||[];
  const allowed=i=>i&&i.url&&IMG_HOSTS.includes(host(i.url));
  const light=i=>/\.jpe?g(\?|$)/i.test(i.url)&&(i.width||0)<=4000&&(i.height||0)<=6000;
  const x=items.find(i=>allowed(i)&&light(i))||items.find(allowed);
  if(!x)throw new Error('openverse: no picture');
  return{u:x.url,c:'Photo: '+String(x.creator||'Unknown').slice(0,40)+' · '+String(x.license||'cc0').toUpperCase()+' / Openverse'};}
async function pickMet(theme){
  const s=await fetch(`${MET}/public/collection/v1.1/search?${new URLSearchParams({q:THEMES[theme],hasImages:'true',limit:'30'})}`,{headers:{'user-agent':UA},signal:AbortSignal.timeout(T)});
  const j=await s.json();const ids=(j&&j.objectIDs)||[];
  // Only objects the museum itself marks public domain, and only its own image host.
  for(const id of ids.slice(0,8)){
    const o=await fetch(`${MET}/public/collection/v1/objects/${id}`,{headers:{'user-agent':UA},signal:AbortSignal.timeout(T)}).catch(()=>null);
    if(!o||!o.ok)continue;
    const d=await o.json().catch(()=>null);
    if(d&&d.isPublicDomain===true&&d.primaryImage&&IMG_HOSTS.includes(host(d.primaryImage)))
      return{u:d.primaryImage,c:'The Met · '+String(d.title||'').slice(0,40)+(d.artistDisplayName?' · '+String(d.artistDisplayName).slice(0,30):'')};
  }
  throw new Error('met: no picture');}
async function pickArtic(theme){
  const q=new URLSearchParams({q:THEMES[theme],limit:'30',fields:'id,title,image_id,artist_title,is_public_domain'});
  const s=await fetch(`${ART}/api/v1/artworks/search?${q}`,{headers:{'user-agent':UA},signal:AbortSignal.timeout(T)});
  const j=await s.json();const items=(j&&j.data)||[];
  const x=items.find(i=>i&&i.image_id&&i.is_public_domain===true);
  if(!x)throw new Error('artic: no picture');
  return{u:`https://www.artic.edu/iiif/2/${x.image_id}/full/1686,/0/default.jpg`,c:'Art Institute of Chicago · '+String(x.title||'').slice(0,40)+(x.artist_title?' · '+String(x.artist_title).slice(0,30):'')};}
// Anime (AI): an original anime-style illustration drawn each day by Pollinations (free, no key). Only these fixed scenes
// are ever sent, never text from a user: adults, athletic clothing, outdoors, safe filter on. No existing characters or
// real people. One picture per scene per IST day, kept in storage so later fetches do not wait for the generator.
const AI=process.env.AI_TEST_BASE||'https://image.pollinations.ai';
const AI_THEMES={runner_w:'a woman running a mountain trail at dawn',runner_m:'a man running a mountain trail at dawn',
  cyclist:'a cyclist riding a winding mountain road at sunset',hiker:'a hiker on a ridge above the clouds',
  city:'a runner on a quiet neon-lit city street at night'};
async function onceAi(theme){
  const t=AI_THEMES[theme]?theme:'runner_w',k='ph:ai:'+t+':'+day();
  const c=await store.get(k).catch(()=>null);if(c&&c.href)return c;
  if(failed.get(k)>Date.now())throw new Error('photo source resting');const rest=await store.get('phf:'+k).catch(()=>null);if(rest&&rest.until>Date.now()){failed.set(k,rest.until);throw new Error('photo source resting')}
  try{// wide shots only: the scenery is the subject and the person a small, distant, fully clothed adult figure
    const prompt='wide cinematic anime style landscape illustration, '+AI_THEMES[t]+', a small distant adult figure in full athletic clothing, the figure takes up a small part of the frame, wholesome, no close-up, no text';
    const seed=[...(t+day())].reduce((h,ch)=>(h*31+ch.charCodeAt(0))>>>0,7)%1e6;
    const url=`${AI}/prompt/${encodeURIComponent(prompt)}?${new URLSearchParams({width:'1080',height:'2340',nologo:'true',safe:'true',seed:String(seed),model:'flux'})}`;
    if(!['image.pollinations.ai'].includes(host(url))&&!process.env.AI_TEST_BASE)throw new Error('ai host not allowed');
    // the generator takes several seconds; only the first fetch of the day waits, everyone after reads storage
    const r=await fetch(url,{signal:AbortSignal.timeout(20000)});const ct=(r.headers.get('content-type')||'').split(';')[0];
    if(!r.ok||!/^image\/(jpeg|png)$/.test(ct))throw new Error('ai '+r.status+' '+ct);
    const b=Buffer.from(await r.arrayBuffer());if(b.length>4e6)throw new Error('ai picture too big');
    const v={href:'data:'+ct+';base64,'+b.toString('base64'),credit:'AI illustration · Pollinations'};await store.set(k,v).catch(()=>{});return v;}
  catch(e){const until=Date.now()+18e5;failed.set(k,until);await store.set('phf:'+k,{until}).catch(()=>{});throw e}}
// shortcut: image bytes cached per serverless instance only (20 entries); add a shared cache if photo traffic grows.
const mem=new Map(),failed=new Map();
const SRC=['nasa','openverse','met','artic'],KEYS=Object.keys(THEMES);
const shuffle=a=>{const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
// One source and theme: the day's pick, the rest marker, and the image bytes.
async function once(src,theme,W,H){
  const k='ph:'+src+':'+(src==='nasa'?'':theme)+':'+day();
  let pick=await store.get(k).catch(()=>null);
  // a failed pick (rate limit, outage) is not retried for 30 minutes, so wallpapers do not wait on it each time
  // the rest marker is kept in shared storage, so every server instance sees it, not only the one that failed
  if(!pick){if(failed.get(k)>Date.now())throw new Error('photo source resting');const rest=await store.get('phf:'+k).catch(()=>null);if(rest&&rest.until>Date.now()){failed.set(k,rest.until);throw new Error('photo source resting')}
    try{pick=src==='nasa'?await pickNasa():src==='met'?await pickMet(theme):src==='artic'?await pickArtic(theme):await pickOpenverse(theme,W,H);}catch(e){const until=Date.now()+18e5;failed.set(k,until);await store.set('phf:'+k,{until}).catch(()=>{});throw e}
    await store.set(k,pick).catch(()=>{});}
  const url=pick.sized?pick.u+(pick.u.includes('?')?'&':'?')+new URLSearchParams({w:W,h:H,fit:'crop',crop:'entropy',fm:'jpg',q:'80'}):pick.u;
  if(!IMG_HOSTS.includes(host(url)))throw new Error('photo host not allowed');
  let href=mem.get(url);
  if(!href){const r=await fetch(url,{headers:{'user-agent':UA},signal:AbortSignal.timeout(T)});const ct=(r.headers.get('content-type')||'').split(';')[0];
    if(!r.ok||!/^image\/(jpeg|png)$/.test(ct))throw new Error('photo fetch '+r.status+' '+ct);
    const b=Buffer.from(await r.arrayBuffer());if(b.length>8e6)throw new Error('photo too big');
    href='data:'+ct+';base64,'+b.toString('base64');if(mem.size>=20)mem.clear();mem.set(url,href);}
  return{href,credit:pick.c};}
// src=random and theme=random walk the candidates in a fresh order and keep the first that works, so a random
// wallpaper never lands on the fallback while another source still has a picture.
async function get(p,W,H){
  if(p&&p.src==='ai')return onceAi(p.theme==='random'?Object.keys(AI_THEMES)[Math.floor(Math.random()*Object.keys(AI_THEMES).length)]:p.theme);
  const src=SRC.includes(p&&p.src)?p.src:(p&&p.src==='unsplash'?'openverse':'nasa');
  const theme=p&&p.theme==='random'?'random':(THEMES[p&&p.theme]?p.theme:'mountains');
  const srcs=p&&p.src==='random'?shuffle(SRC):[src],themes=theme==='random'?shuffle(KEYS):[theme];
  let last=null;
  for(const s of srcs)for(const t of (s==='nasa'?[themes[0]]:themes)){
    try{return await once(s,t,W,H)}catch(e){last=e}
  }
  throw last||new Error('no picture');}
module.exports={get,THEMES,AI_THEMES};
