// intervals.icu bridge. The person pastes their OWN athlete id and API key (intervals.icu, Settings, Developer Settings).
// Garmin, COROS, Polar, Wahoo and others sync into intervals.icu, so one key covers any watch. Read-only: completed
// activities (km by sport) and wellness (sleep, readiness). The key is stored encrypted with the rest of the keys.
// Strava activities are not shared by intervals.icu through its API, so Strava keeps its own connection.
// Tested against a local mock only: paths and fields come from the public API cookbook on forum.intervals.icu.
const BASE=process.env.ICU_TEST_BASE||'https://intervals.icu/api/v1';
const auth=k=>'Basic '+Buffer.from('API_KEY:'+k).toString('base64');
const okId=s=>/^i?\d{1,12}$/.test(String(s||'').trim());
const okKey=s=>/^[A-Za-z0-9]{12,64}$/.test(String(s||'').trim());
async function get(c,path,params){
  const r=await fetch(`${BASE}/athlete/${encodeURIComponent(c.a)}${path}?${new URLSearchParams(params)}`,{headers:{accept:'application/json',authorization:auth(c.k)}});
  if(!r.ok){const e=new Error('intervals '+r.status);e.reauth=r.status===401||r.status===403||r.status===404;throw e}
  return r.json();}
const check=async c=>{const d=new Date(Date.now()+19800000).toISOString().slice(0,10);await get(c,'/wellness',{oldest:d,newest:d});return true};
// activity type -> sport. Run counts runs, trail, walks and hikes. Ride counts road, mountain, gravel and virtual rides
// (not e-bike, same rule as Strava). Swim counts pool and open water. Distance arrives in metres.
const sportOf=t=>/^(Run|TrailRun|VirtualRun|Walk|Hike)$/.test(t||'')?'run':/^(Ride|MountainBikeRide|GravelRide|VirtualRide)$/.test(t||'')?'ride':/^(Swim|OpenWaterSwim)$/.test(t||'')?'swim':null;
const num=x=>typeof x==='number'&&isFinite(x)?x:null;
async function data(c){
  const n=new Date(Date.now()+19800000),day=n.toISOString().slice(0,10),yr0=Date.UTC(n.getUTCFullYear(),0,1),
    from=new Date(Math.min(yr0,Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())-70*864e5)).toISOString().slice(0,10),
    w0=new Date(n.getTime()-3*864e5).toISOString().slice(0,10);
  const [acts,well]=await Promise.all([get(c,'/activities',{oldest:from,newest:day}),get(c,'/wellness',{oldest:w0,newest:day}).catch(e=>{if(e.reauth)throw e;return[]})]);
  const log={};
  for(const a of Array.isArray(acts)?acts:[]){const sp=sportOf(a&&a.type),km=(+(a&&a.distance)||0)/1000,d=String((a&&a.start_date_local)||'').slice(0,10);
    if(!sp||!km||!/^\d{4}-\d\d-\d\d$/.test(d))continue;(log[d]||(log[d]={run:0,ride:0,swim:0}))[sp]+=km}
  const rows=(Array.isArray(well)?well:[]).filter(Boolean).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  const last=rows.filter(r=>num(r.readiness)!=null||num(r.sleepScore)!=null||num(r.sleepSecs)!=null).pop()||{};
  return{log,w:{recovery:num(last.readiness)!=null?Math.round(last.readiness):null,sleep:num(last.sleepScore)!=null?Math.round(last.sleepScore):null}};}
module.exports={data,check,okId,okKey,sportOf};
