// Weather, air quality and sun times from Open-Meteo (free, no key, non-commercial use, attribution required).
// Cached 1 hour per rounded location so many users do not hammer the free service.
const store=require('./store');
const key=c=>(+c.lat).toFixed(2)+','+(+c.lon).toFixed(2);
// Previews take any coordinates from anyone, so they never touch storage (its monthly operations are shared by every
// saved wallpaper): they use this per-instance memory instead, capped so it cannot grow without end.
const mem=new Map();
async function one(c,preview){const k='e2:'+key(c);const h=preview?mem.get(k):await store.get(k);if(h&&Date.now()-h.at<3600000)return h.v;
  const la=(+c.lat).toFixed(2),lo=(+c.lon).toFixed(2);
  const [w,a]=await Promise.all([
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto&forecast_days=3`).then(r=>r.json()).catch(()=>null),
    fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${la}&longitude=${lo}&current=us_aqi`).then(r=>r.json()).catch(()=>null)]);
  const v={temp:w&&w.current?Math.round(w.current.temperature_2m):null,code:w&&w.current?w.current.weather_code:null,hi:w&&w.daily?Math.round(w.daily.temperature_2m_max[0]):null,lo:w&&w.daily?Math.round(w.daily.temperature_2m_min[0]):null,
    rise:w&&w.daily&&w.daily.sunrise?w.daily.sunrise[0].slice(11,16):null,set:w&&w.daily&&w.daily.sunset?w.daily.sunset[0].slice(11,16):null,off:w&&w.utc_offset_seconds!=null?w.utc_offset_seconds:null,days:w&&w.daily&&w.daily.sunrise&&w.daily.sunset&&w.daily.time?w.daily.time.map((d,i)=>({d,rise:(w.daily.sunrise[i]||'').slice(11,16),set:(w.daily.sunset[i]||'').slice(11,16)})):null,aqi:a&&a.current&&a.current.us_aqi!=null?Math.round(a.current.us_aqi):null};
  if(v.temp!=null||v.rise){const e={at:Date.now(),v};if(!preview)await store.set(k,e,7200);else{if(mem.size>=500)mem.clear();mem.set(k,e);}}return v;}
module.exports=async(cards,preview)=>{const out={};for(const c of cards)if((c.t==='weather'||c.t==='sun')&&!out[key(c)])out[key(c)]=await one(c,!!preview).catch(()=>null);return out;};
module.exports.key=key;
