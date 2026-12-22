// Per-user data from THEIR OWN Strava / WHOOP apps. Credentials are decrypted only here.
const {dec,enc}=require('./crypto');const store=require('./store');
const form=o=>new URLSearchParams(o);
// A refused refresh (HTTP 400/401: token revoked or expired) needs the user to reconnect. Other failures (rate limit,
// outage) are temporary, so they do not set reauth and the wallpaper does not ask the user to do anything.
// Save a renewed refresh token onto the record as it is now, and only if it still holds the token this render used:
// a setup deleted, saved or disconnected meanwhile must not be brought back or undone by this late write.
async function keepRt(id,p,old,rt){const f=await store.get('u:'+id);if(!f||!f.sec)return;const s=dec(f.sec);if(!s[p]||s[p].rt!==old)return;s[p].rt=rt;f.sec=enc(s);await store.set('u:'+id,f);}
const fail=(name,r)=>{const e=new Error(name+' refresh failed');e.reauth=r.status===400||r.status===401;return e;};
async function stravaToken(rec,sec){const s=sec.strava;const r=await fetch('https://www.strava.com/oauth/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:form({client_id:s.cid,client_secret:s.secret,refresh_token:s.rt,grant_type:'refresh_token'})});const j=await r.json().catch(()=>({}));if(!j.access_token)throw fail('strava',r);
  if(j.refresh_token&&j.refresh_token!==s.rt){await keepRt(rec.id,'strava',s.rt,j.refresh_token);s.rt=j.refresh_token;}return j.access_token;}
// Strava sport groups. Run km counts runs, walks and hikes. Ride km counts rides, mountain bike, gravel and virtual rides;
// e-bike rides are left out because the motor does part of the work. Swim km counts swims (Strava reports metres).
const sportOf=t=>/Run|Walk|Hike/.test(t||'')?'run':/^(Ride|MountainBikeRide|GravelRide|VirtualRide)$/.test(t||'')?'ride':t==='Swim'?'swim':null;
async function strava(rec,sec){
  const ck='s3:'+rec.id;const c=await store.get(ck);if(c&&Date.now()-c.at<3600000)return c.v;
  const tok=await stravaToken(rec,sec);const n=new Date(Date.now()+330*60000);
  const yr0=Date.UTC(n.getUTCFullYear(),0,1);const y=Math.min(yr0,Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())-70*86400000)/1000-19800;const z=()=>({week:0,month:0,year:0,avg4:0,lastWeek:0,lastMonth:0,h:[0,0,0,0,0,0,0,0]});const by={run:z(),ride:z(),swim:z()};const days=new Set();const dk={run:{},ride:{},swim:{}};
  const dow=(n.getUTCDay()+6)%7;const wk=Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate()-dow);const mo=Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),1),pm=Date.UTC(n.getUTCFullYear(),n.getUTCMonth()-1,1);
  for(let p=1;p<=6;p++){const a=await (await fetch(`https://www.strava.com/api/v3/athlete/activities?per_page=200&page=${p}&after=${y}`,{headers:{authorization:'Bearer '+tok}})).json();
    if(!Array.isArray(a)||!a.length)break;
    for(const x of a){const dd=(x.start_date_local||'').slice(0,10);if(dd)days.add(dd);const g=sportOf(x.sport_type||x.type);if(!g)continue;if(dd)dk[g][dd]=Math.round(((dk[g][dd]||0)+(+x.distance||0)/1000)*100)/100;const o=by[g];const t=Date.parse((x.start_date_local||'').slice(0,10));const k=(+x.distance||0)/1000;if(t>=yr0)o.year+=k;if(t>=mo)o.month+=k;if(t>=wk)o.week+=k;if(t<wk&&t>=wk-28*86400000)o.avg4+=k/4;if(t>=wk-7*86400000&&t<wk)o.lastWeek+=k;if(t>=pm&&t<mo)o.lastMonth+=k;const hi=t>=wk?0:Math.floor((wk-t-1)/(7*86400000))+1;if(hi<8)o.h[hi]+=k;}
    if(a.length<200)break;}
  const out={...by.run,by,days:[...days],dk};await store.set(ck,{at:Date.now(),v:out},7200);return out;}
async function whoopToken(rec,sec){const w=sec.whoop;const tc=await store.get('wt:'+rec.id),tt=tc&&tc.e&&Date.now()<tc.exp?(()=>{try{return dec(tc.e).t}catch{return null}})():null;if(tt)return tt;const r=await fetch('https://api.prod.whoop.com/oauth/oauth2/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:form({grant_type:'refresh_token',refresh_token:w.rt,client_id:w.cid,client_secret:w.secret,scope:'offline'})});const j=await r.json().catch(()=>({}));if(!j.access_token)throw fail('whoop',r);
  if(j.refresh_token&&j.refresh_token!==w.rt){await keepRt(rec.id,'whoop',w.rt,j.refresh_token);w.rt=j.refresh_token;}// the access token is cached encrypted like every other credential (older plaintext entries are ignored and replaced)
  await store.set('wt:'+rec.id,{e:enc({t:j.access_token}),exp:Date.now()+Math.max(60,(+j.expires_in||3600)-300)*1000},7200).catch(()=>{});return j.access_token;}
async function whoop(rec,sec){
  // data cached 10 min; the access token is cached until it nearly expires, so the rotating refresh token is used rarely
  const ck='w2:'+rec.id;const c=await store.get(ck);if(c&&Date.now()-c.at<600000)return c.v;
  const tok=await whoopToken(rec,sec);const h={authorization:'Bearer '+tok},B='https://api.prod.whoop.com/developer/v2';
  const [r,cy,sl]=await Promise.all([fetch(B+'/recovery?limit=1',{headers:h}),fetch(B+'/cycle?limit=1',{headers:h}),fetch(B+'/activity/sleep?limit=1',{headers:h})].map(p=>p.then(x=>x.json()).catch(()=>({}))));
  const v={recovery:r.records&&r.records[0]&&r.records[0].score?Math.round(r.records[0].score.recovery_score):null,steps:cy.records&&cy.records[0]&&cy.records[0].step_count!=null?Math.round(cy.records[0].step_count):null,strain:cy.records&&cy.records[0]&&cy.records[0].score?cy.records[0].score.strain:null,sleep:sl.records&&sl.records[0]&&sl.records[0].score?Math.round(sl.records[0].score.sleep_performance_percentage):null};
  await store.set(ck,{at:Date.now(),v},7200);return v;}
async function ouraToken(rec,sec){const o=sec.oura;const r=await fetch('https://api.ouraring.com/oauth/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:form({grant_type:'refresh_token',refresh_token:o.rt,client_id:o.cid,client_secret:o.secret})});const j=await r.json().catch(()=>({}));if(!j.access_token)throw fail('oura',r);
  if(j.refresh_token&&j.refresh_token!==o.rt){await keepRt(rec.id,'oura',o.rt,j.refresh_token);o.rt=j.refresh_token;}return j.access_token;}
async function oura(rec,sec){
  // cached 1 hour: Oura refresh tokens are single-use, so refresh as rarely as possible
  const ck='o:'+rec.id;const c=await store.get(ck);if(c&&Date.now()-c.at<3600000)return c.v;
  const tok=await ouraToken(rec,sec);const h={authorization:'Bearer '+tok},B='https://api.ouraring.com/v2/usercollection';
  const d2=new Date(Date.now()+19800000),end=d2.toISOString().slice(0,10),st=new Date(d2.getTime()-3*86400000).toISOString().slice(0,10);
  const [ds,sl]=await Promise.all([fetch(`${B}/daily_sleep?start_date=${st}&end_date=${end}`,{headers:h}),fetch(`${B}/sleep?start_date=${st}&end_date=${end}`,{headers:h})].map(p=>p.then(x=>x.json()).catch(()=>({}))));
  const lastS=(ds.data||[]).slice(-1)[0];const longs=(sl.data||[]).filter(x=>x.type==='long_sleep'||!x.type).slice(-1)[0];
  const v={score:lastS&&lastS.score!=null?lastS.score:null,secs:longs&&longs.total_sleep_duration!=null?longs.total_sleep_duration:null};
  await store.set(ck,{at:Date.now(),v},7200);return v;}
const coros=require('./coros');const garmin=require('./garmin');const icu=require('./intervals');
async function icuData(rec,sec){const ck='i:'+rec.id;const c=await store.get(ck);if(c&&Date.now()-c.at<3600000)return c.v;const v=await icu.data(sec.intervals);await store.set(ck,{at:Date.now(),v},7200);return v;}
async function garminData(rec,sec){const ck='g:'+rec.id;const c=await store.get(ck);if(c&&Date.now()-c.at<3600000)return c.v;const v=await garmin.data(sec.garmin.k,rec.id);await store.set(ck,{at:Date.now(),v},7200);return v;}
async function corosData(rec,sec){
  // cached 1 hour. COROS may rotate the refresh token, so it is saved whenever a new one comes back.
  const ck='c:'+rec.id;const c=await store.get(ck);if(c&&Date.now()-c.at<3600000)return c.v;
  const r=await coros.refresh(sec.coros.rt);const j=await r.json().catch(()=>({}));if(!j.access_token)throw fail('coros',r);
  if(j.refresh_token&&j.refresh_token!==sec.coros.rt){await keepRt(rec.id,'coros',sec.coros.rt,j.refresh_token);sec.coros.rt=j.refresh_token;}
  const [sl,rc]=await coros.callTools(j.access_token,[['querySleepOverview',{days:2}],['queryRecoveryStatus',{}]]);
  const v={recovery:coros.recoveryPct(rc),sleep:coros.sleepScore(sl)};
  await store.set(ck,{at:Date.now(),v},7200);return v;}
// Opt-in: a provider is only contacted when the user turned it on AND connected it.
const {INTEG}=require('./util');
const integOf=(rec,sec)=>{const c=rec.cfg||{};if(c.integ)return c.integ;
  // records saved before opt-in existed: keep what they already had
  const has=t=>(c.cards||[]).some(x=>x.t===t);
  return{strava:!!(sec.strava&&sec.strava.rt),whoop:!!(sec.whoop&&sec.whoop.rt),oura:!!(sec.oura&&sec.oura.rt),coros:!!(sec.coros&&sec.coros.rt),garmin:false,intervals:!!(sec.intervals&&sec.intervals.k),weather:has('weather'),sun:has('sun'),race:has('race')};};
// Hand-logged km (rec.log = {YYYY-MM-DD:{run,ride,swim}}), added on top of whatever other source is on. Weeks run Monday to Sunday (IST).
function manualMerge(out,log){const n=new Date(Date.now()+330*60000),T=Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate()),dow=(n.getUTCDay()+6)%7,wk=T-dow*864e5,mo=Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),1),pm=Date.UTC(n.getUTCFullYear(),n.getUTCMonth()-1,1),yr=Date.UTC(n.getUTCFullYear(),0,1);
  const by=out.by||(out.by={});for(const sp of ['run','ride','swim']){const o=by[sp]||(by[sp]={week:0,month:0,year:0,avg4:0});o.lastWeek=o.lastWeek||0;o.lastMonth=o.lastMonth||0;o.h=o.h||[0,0,0,0,0,0,0,0];
    for(const k of Object.keys(log)){const t=Date.parse(k),v=+(log[k]&&log[k][sp])||0;if(!v||isNaN(t))continue;if(t>=yr)o.year+=v;if(t>=mo)o.month+=v;if(t>=wk)o.week+=v;else if(t>=wk-28*864e5)o.avg4+=v/4;
      if(t>=wk-7*864e5&&t<wk)o.lastWeek+=v;if(t>=pm&&t<mo)o.lastMonth+=v;const hi=t>=wk?0:Math.floor((wk-t-1)/(7*864e5))+1;if(hi<8)o.h[hi]+=v}}
  out.periodKm=Object.assign({},out.periodKm,by.run);out.weekKm=by.run.week;out.avg4=by.run.avg4}
module.exports=async rec=>{
  const sec=rec.sec?dec(rec.sec):{};const on=integOf(rec,sec);const out={connected:false,periodKm:{},integ:on,reauth:[]};
  const miss=p=>e=>{if(e&&e.reauth)out.reauth.push(p);return null;};
  const go=p=>on[p]&&sec[p]&&sec[p].rt;
  const [s,w,o,cz,gz,iz]=await Promise.all([go('strava')?strava(rec,sec).catch(miss('strava')):null,go('whoop')?whoop(rec,sec).catch(miss('whoop')):null,go('oura')?oura(rec,sec).catch(miss('oura')):null,go('coros')?corosData(rec,sec).catch(miss('coros')):null,on.garmin&&sec.garmin&&sec.garmin.k?garminData(rec,sec).catch(miss('garmin')):null,on.intervals&&sec.intervals&&sec.intervals.k?icuData(rec,sec).catch(miss('intervals')):null]);
  // a source with no reading (null) leaves the lower-priority source's number in place instead of blanking it
  const put=v=>{for(const k of Object.keys(v))if(v[k]!=null)out[k]=v[k]};
  // intervals.icu: lowest priority. Km by sport and its wellness numbers; any direct connection below overrides it.
  if(iz){out.connected=true;out.intervals=true;const t={};manualMerge(t,iz.log);out.by=t.by;out.periodKm=t.periodKm;out.weekKm=t.weekKm;out.avg4=t.avg4;if(iz.w.recovery!=null)out.recovery=iz.w.recovery;if(iz.w.sleep!=null)out.sleep=iz.w.sleep;}
  // Garmin (the user's own Personal API key): battery in place of recovery, sleep score, steps. COROS or WHOOP numbers win if also on.
  if(gz){out.connected=true;out.garmin=true;put(gz);}
  // COROS fills the recovery and sleep row; if WHOOP is also on, WHOOP's numbers win
  if(cz){out.connected=true;out.coros=true;put(cz);}
  if(o){out.connected=true;out.oura=o;}
  if(s){out.connected=true;out.periodKm=s;out.weekKm=s.week;out.avg4=s.avg4;out.by=s.by;}
  if(w){out.connected=true;put(w);}
  if(on.manual&&rec.log)manualMerge(out,rec.log);
  // dates with any training, for the trained-days grid (a hand-log day counts when it has km in it)
  const has=l=>Object.keys(l||{}).filter(k=>l[k]&&Object.values(l[k]).some(v=>+v>0));
  // km per day per sport, for the Eddington and year cards: Strava wins over intervals.icu (as for the totals), the log adds
  const dk={run:{},ride:{},swim:{}},addDays=(src,f)=>{for(const day of Object.keys(src||{}))for(const sp of ['run','ride','swim']){const v=+f(src[day],sp)||0;if(v>0)dk[sp][day]=Math.round(((dk[sp][day]||0)+v)*100)/100}};
  if(s&&s.dk){for(const sp of ['run','ride','swim'])Object.assign(dk[sp],s.dk[sp]||{})}else if(iz)addDays(iz.log,(v,sp)=>v&&v[sp]);
  if(on.manual)addDays(rec.log,(v,sp)=>v&&v[sp]);out.dk=dk;
  out.days=[...new Set([...(s&&s.days||[]),...(iz?has(iz.log):[]),...(on.manual?has(rec.log):[]),...Object.keys(rec.log||{}).filter(k=>rec.log[k]&&rec.log[k].done)])];
  return out;};
module.exports.integOf=integOf;
// which integrations are connected or have keys saved, for the builder (never the secrets themselves)
module.exports.statusOf=sec=>({connected:{strava:!!(sec.strava&&sec.strava.rt),whoop:!!(sec.whoop&&sec.whoop.rt),oura:!!(sec.oura&&sec.oura.rt),coros:!!(sec.coros&&sec.coros.rt),garmin:!!(sec.garmin&&sec.garmin.k),intervals:!!(sec.intervals&&sec.intervals.k)},hasKeys:{strava:!!sec.strava,whoop:!!sec.whoop,oura:!!sec.oura,coros:false,garmin:!!(sec.garmin&&sec.garmin.k),intervals:!!(sec.intervals&&sec.intervals.k)}});
