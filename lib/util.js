// JSON body, at most 32 KB. Returns null when the body is too big, {} when it is not valid JSON.
const MAXB=32768;
const parse=s=>{try{const o=JSON.parse(s||'{}');return o&&typeof o==='object'?o:{}}catch{return{}}};
exports.body=async req=>{if(req.body&&typeof req.body==='object')return JSON.stringify(req.body).length>MAXB?null:req.body;
 if(typeof req.body==='string')return req.body.length>MAXB?null:parse(req.body);
 let s='';for await(const c of req){s+=c;if(s.length>MAXB)return null}return parse(s)};
exports.origin=req=>process.env.BASE_URL||`https://${req.headers['x-forwarded-host']||req.headers.host}`.replace(/^https:\/\/localhost/,'http://localhost');
exports.json=(res,code,o)=>{res.statusCode=code;res.setHeader('content-type','application/json');res.setHeader('cache-control','no-store');res.end(JSON.stringify(o))};
exports.q=req=>new URL(req.url,'http://x').searchParams;
const INTEG=['strava','whoop','oura','coros','garmin','intervals','weather','sun','race','manual'];
exports.INTEG=INTEG;
// which integration each card type needs (opt-in). Cards of an integration that is off are not drawn and load nothing.
exports.NEEDS={run:'strava',mileage:'strava',stats:'strava',edd:'strava',year:'strava',sleep:'oura',weather:'weather',sun:'sun',race:'race'};
const clip=(s,n)=>String(s==null?'':s).slice(0,n);
exports.clip=clip;
// validate and trim user config
// Phone size: the builder's own limits (300-4000 x 600-6000) and at most 12 MP, so one request cannot ask for a huge render.
// Sizes outside that are scaled down keeping the aspect ratio, so older saved sizes still render.
const MAXPX=12e6;
const phoneSize=v=>{const m=/^(\d{3,4})x(\d{3,4})$/.exec(String(v||''));if(!m)return '1179x2556';let w=+m[1],h=+m[2];
 const f=Math.min(1,4000/w,6000/h,Math.sqrt(MAXPX/(w*h)));if(f<1){w=Math.floor(w*f);h=Math.floor(h*f);}
 if(w<100||h<100)return '1179x2556';return w+'x'+h;};
exports.phoneSize=phoneSize;
const SPORTS=['run','ride','swim'];const SHOWS=['left','pct','total'];
const TONES=['easy','moderate','hardcore','empathy','any'];const QSPORTS=['any','running','triathlon','cycling','swimming','strength','hiking','hybrid'];
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
exports.cleanCfg=c=>{c=obj(c)?c:{};if(!obj(c.goal))c.goal={};const o={look:['count','ring','board','stride','minimal','dots','quiet','line','volt','editorial','track','photo','noir'].includes(c.look)?c.look:'grid',phone:phoneSize(c.phone),filler:['quote','bar'].includes(c.filler)?c.filler:'',gridlay:['smart','centre','left'].includes(c.gridlay)?c.gridlay:'smart',accent:['green','red','blue','amber','violet'].includes(c.accent)?c.accent:'',
 goal:{name:clip(c.goal&&c.goal.name,24)||'MY GOAL',date:/^\d{4}-\d\d-\d\d$/.test(c.goal&&c.goal.date)?c.goal.date:'',days:Math.max(0,Math.min(365,Math.floor(+(c.goal&&c.goal.days)||0))),start:/^\d{4}-\d\d-\d\d$/.test(c.goal&&c.goal.start)?c.goal.start:''},cards:[]};
 if(c.device)o.device=clip(c.device,40);
 if(c.look==='photo'){const P=obj(c.photo)?c.photo:{};o.photo=P.src==='pinterest'?{src:'pinterest',theme:require('./photo').board(P.theme)}:{src:['nasa','openverse','met','artic','random'].includes(P.src)?P.src:(P.src==='unsplash'?'openverse':'nasa'),theme:(P.theme==='random'||Object.prototype.hasOwnProperty.call(require('./photo').THEMES,P.theme))?P.theme:'mountains'};}
 if(c.fill==='trained')o.fill='trained';if(Number.isInteger(c.attempt)&&c.attempt>1)o.attempt=Math.min(99,c.attempt);if(c.finalweek===true)o.finalweek=true;
 if(c.integ&&typeof c.integ==='object'){o.integ={};for(const k of INTEG)o.integ[k]=c.integ[k]===true;}
 for(const k of (Array.isArray(c.cards)?c.cards:[]).slice(0,6)){if(!obj(k))continue;
  if(k.t==='birthday') o.cards.push({t:'birthday',label:clip(k.label,22)||'BIRTHDAY',date:/^\d\d-\d\d$/.test(k.date)?k.date:'01-01'});
  else if(k.t==='run'){const sp=SPORTS.includes(k.sport)?k.sport:'run';o.cards.push({t:'run',show:SHOWS.includes(k.show)?k.show:'left',sport:sp,label:clip(k.label,22)||sp.toUpperCase()+' GOAL',target:Math.max(1,Math.min(99999,+k.target||100)),period:['week','month','year'].includes(k.period)?k.period:'month',...(k.pace===true?{pace:true}:{})});}
  else if(k.t==='edd') o.cards.push({t:'edd',sport:['run','ride'].includes(k.sport)?k.sport:'ride',label:clip(k.label,22)});
  else if(k.t==='year') o.cards.push({t:'year',label:clip(k.label,22)||'THIS YEAR'});
  else if(k.t==='race') o.cards.push({t:'race',label:clip(k.label,22)||'NEXT PUNE RACE'});
  else if(k.t==='plan') o.cards.push({t:'plan',show:SHOWS.includes(k.show)?k.show:'left',label:clip(k.label,22)||'WEEKLY PLAN',dist:Math.max(1,Math.min(250,+k.dist||21.1)),base:Math.max(0,Math.min(300,+k.base||0)),start:/^\d{4}-\d\d-\d\d$/.test(k.start)?k.start:'',...(k.today===true?{today:true}:{})});
  else if(k.t==='diet') o.cards.push({t:'diet',label:clip(k.label,22)||'NUTRITION',focus:clip(k.focus,40),targets:(Array.isArray(k.targets)?k.targets:[]).filter(obj).slice(0,4).map(x=>({l:clip(x.l,10),v:clip(x.v,8)})).filter(x=>x.l||x.v)});
  else if(k.t==='weather'||k.t==='sun'){const la=+k.lat,lo=+k.lon;const ok=isFinite(la)&&isFinite(lo)&&Math.abs(la)<=90&&Math.abs(lo)<=180&&(la||lo);o.cards.push({t:k.t,label:clip(k.label,22),slim:k.slim===true,place:clip(k.place,28)||'Pune',lat:ok?+la.toFixed(4):18.5204,lon:ok?+lo.toFixed(4):73.8567});}
  else if(k.t==='since') o.cards.push({t:'since',label:clip(k.label,22)||'DAYS SINCE',date:/^\d{4}-\d\d-\d\d$/.test(k.date)?k.date:''});
  else if(k.t==='quote') o.cards.push({t:'quote',label:'',text:clip(k.text,80),tone:TONES.includes(k.tone)?k.tone:'',sport:QSPORTS.includes(k.sport)?k.sport:'any',cat:require('./gen').CATS.includes(k.cat)?k.cat:''});
  else if(k.t==='sleep') o.cards.push({t:'sleep',label:clip(k.label,22)});
  else if(k.t==='stats') o.cards.push({t:'stats',sport:['run','ride','swim'].includes(k.sport)?k.sport:'all',label:clip(k.label,22),view:['week','lastweek','month','lastmonth','next'].includes(k.view)?k.view:'lastweek'});
  else if(k.t==='mileage') o.cards.push({t:'mileage',show:SHOWS.includes(k.show)?k.show:'left',sport:SPORTS.includes(k.sport)?k.sport:'run',label:clip(k.label,22),week:Math.max(0,Math.min(500,+k.week||0)),month:Math.max(1,Math.min(5000,+k.month||100))});
  else if(k.t==='stickers') o.cards.push({t:'stickers',label:clip(k.label,22),items:(Array.isArray(k.items)?k.items:[]).filter(i=>typeof i==='string'||typeof i==='number').slice(0,8).map(i=>clip(i,30).trim()).filter(Boolean)});
  else if(k.t==='list') o.cards.push({t:'list',label:clip(k.label,22)||'THIS YEAR',...(k.daily===true?{daily:true}:{}),items:(Array.isArray(k.items)?k.items:[]).filter(obj).slice(0,12).map(i=>({text:clip(i.text,30),due:/^\d{4}-\d\d-\d\d$/.test(i.due)?i.due:'',done:!!i.done,...(k.daily===true&&/^\d{4}-\d\d-\d\d$/.test(i.on)?{on:i.on}:{})})).filter(i=>i.text)});
 }return o;};
