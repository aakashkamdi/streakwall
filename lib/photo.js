// Daily photo backdrop for the Photo look. Only sources that allow this use:
//  - NASA APOD: public-domain entries only (any entry with a copyright holder is skipped). NASA_KEY, else NASA's DEMO_KEY.
//  - Unsplash: needs UNSPLASH_KEY (free). The Unsplash licence allows this; the credit is drawn on the wallpaper.
// One pick per source and theme per IST day, shared by everyone. The image is fetched at the screen's own size where the
// source can resize (Unsplash); NASA images are cropped to fill. Hosts are fixed, so nothing here fetches a user's URL.
const store=require('./store');
const THEMES={mountains:'mountains',ocean:'ocean',city:'city at night',forest:'forest',desert:'desert',minimal:'minimal texture',running:'running track'};
// api.nasa.gov's planetary/apod was archived on 1 December 2026. The feed that replaced it lists the
// same entries, with the picture itself on NASA's asset host rather than on apod.nasa.gov.
const NASA=process.env.NASA_TEST_BASE||'https://science.nasa.gov/wp-json/wp/v2/apod-basic',UNS=process.env.UNSPLASH_TEST_BASE||'https://api.unsplash.com';
const day=(o=0)=>new Date(Date.now()+19800000-o*864e5).toISOString().slice(0,10);
const host=u=>{try{return new URL(u).hostname}catch{return ''}};
const IMG_HOSTS=['assets.science.nasa.gov','apod.nasa.gov','images.unsplash.com'];
const T=4000;
async function pickNasa(){
  // Newest first, so the first entry that passes is the most recent public-domain picture.
  const r=await fetch(`${NASA}?${new URLSearchParams({per_page:'25'})}`,{signal:AbortSignal.timeout(T)});
  const a=await r.json();if(!Array.isArray(a))throw new Error('nasa '+r.status);
  const x=a.find(e=>e&&e.media_type==='image'&&!e.copyright&&IMG_HOSTS.includes(host(e.hdurl||e.url)));
  if(!x)throw new Error('nasa: no public-domain image in the feed');
  return{u:x.hdurl||x.url,c:'NASA APOD · '+String(x.title||'').slice(0,40)};}
async function pickUnsplash(theme){
  const key=process.env.UNSPLASH_KEY;if(!key)throw new Error('UNSPLASH_KEY missing');const h={authorization:'Client-ID '+key};
  const r=await fetch(`${UNS}/photos/random?${new URLSearchParams({query:THEMES[theme],orientation:'portrait',content_filter:'high'})}`,{headers:h,signal:AbortSignal.timeout(T)});
  const j=await r.json();const u=j&&j.urls&&j.urls.raw;if(!u||!IMG_HOSTS.includes(host(u)))throw new Error('unsplash '+r.status);
  // Unsplash asks apps to report each use of a photo through this link
  if(j.links&&host(j.links.download_location)===host(UNS))fetch(j.links.download_location,{headers:h,signal:AbortSignal.timeout(T)}).catch(()=>{});
  return{u,c:'Photo: '+String(j.user&&j.user.name||'').slice(0,40)+' / Unsplash',sized:true};}
// shortcut: image bytes cached per serverless instance only (20 entries); add a shared cache if NASA or Unsplash traffic grows.
const mem=new Map(),failed=new Map();
async function get(p,W,H){
  const src=p&&p.src==='unsplash'?'unsplash':'nasa',theme=THEMES[p&&p.theme]?p.theme:'mountains',k='ph:'+src+':'+(src==='nasa'?'':theme)+':'+day();
  let pick=await store.get(k).catch(()=>null);
  // a failed pick (no key, rate limit, outage) is not retried for 30 minutes, so wallpapers do not wait on it each time
  // the rest marker is kept in shared storage, so every server instance sees it, not only the one that failed
  if(!pick){if(failed.get(k)>Date.now())throw new Error('photo source resting');const rest=await store.get('phf:'+k).catch(()=>null);if(rest&&rest.until>Date.now()){failed.set(k,rest.until);throw new Error('photo source resting')}
    try{pick=src==='nasa'?await pickNasa():await pickUnsplash(theme);}catch(e){const until=Date.now()+18e5;failed.set(k,until);await store.set('phf:'+k,{until}).catch(()=>{});throw e}
    await store.set(k,pick).catch(()=>{});}
  const url=pick.sized?pick.u+(pick.u.includes('?')?'&':'?')+new URLSearchParams({w:W,h:H,fit:'crop',crop:'entropy',fm:'jpg',q:'80'}):pick.u;
  if(!IMG_HOSTS.includes(host(url)))throw new Error('photo host not allowed');
  let href=mem.get(url);
  if(!href){const r=await fetch(url,{signal:AbortSignal.timeout(T)});const ct=(r.headers.get('content-type')||'').split(';')[0];
    if(!r.ok||!/^image\/(jpeg|png)$/.test(ct))throw new Error('photo fetch '+r.status+' '+ct);
    const b=Buffer.from(await r.arrayBuffer());if(b.length>8e6)throw new Error('photo too big');
    href='data:'+ct+';base64,'+b.toString('base64');if(mem.size>=20)mem.clear();mem.set(url,href);}
  return{href,credit:pick.c};}
module.exports={get,THEMES};
