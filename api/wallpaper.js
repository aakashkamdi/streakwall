const {limit}=require('../lib/rate');const store=require('../lib/store');const {png}=require('../lib/render');const getData=require('../lib/data');const {q,cleanCfg,NEEDS,INTEG}=require('../lib/util');const races=require('../lib/races');const envf=require('../lib/env');
const iso=(n=0)=>new Date(Date.now()+19800000+n*864e5).toISOString().slice(0,10);
module.exports=async(req,res)=>{const p=q(req);
  // previews render anything anyone sends, so they are limited. Saved wallpapers (?id=) are not: their config is already
  // validated, the CDN serves most fetches, and many phones can share one carrier IP at the same morning minute.
  if((p.get('cfg')||p.get('sample'))&&limit(req,res,'preview',240,60000))return;
  const sample=p.get('sample')||p.get('cfg');let cfg,d;
  if(p.get('cfg')){let c={};try{c=JSON.parse(p.get('cfg'))}catch{}cfg=cleanCfg(c);cfg.integ=cfg.integ||{};d={connected:p.get('conn')==='1',recovery:86,sleep:77,strain:4.0,weekKm:12.4,avg4:12,periodKm:{month:61.4,week:12.4,year:700},by:{ride:{week:86.2,month:310.5,year:4100,avg4:80},swim:{week:3.5,month:14.2,year:150,avg4:3}}};}
  else if(sample){cfg=cleanCfg({integ:{strava:true,whoop:true,oura:true,weather:true,sun:true,race:true},look:p.get('look'),phone:p.get('phone'),goal:{name:'Half Marathon',date:iso(54),start:iso(-66)},cards:[{t:'birthday',label:'Birthday · Mom',date:'12-23'},{t:'plan',label:'Weekly plan',dist:21.1,base:12,start:iso(-22)},{t:'diet',label:'Daily nutrition',focus:'High protein, no sugar',targets:[{l:'g protein',v:'100'},{l:'L water',v:'3'}]},{t:'list',label:'2027',items:[{text:'Run a sub-2 half',due:'2027-02-14',done:false},{text:'First 100 km month',done:true},{text:'Ride a century',due:'2027-06-30'},{text:'Climb Kalsubai',due:'2027-01-26'},{text:'Sleep 8h for 30 days',done:true}]}]});
    d={connected:true,recovery:86,sleep:77,strain:4.0,weekKm:12.4,avg4:12,periodKm:{month:61.4,week:12.4,year:700},by:{ride:{week:86.2,month:310.5,year:4100,avg4:80},swim:{week:3.5,month:14.2,year:150,avg4:3}}};}
  else{const rec=await store.get('u:'+p.get('id'));if(!rec){res.statusCode=404;return res.end('not found');}cfg=rec.cfg;{const g=cfg.goal;if(g&&g.date&&!g.start&&!g.days){g.start=new Date(Date.now()+19800000).toISOString().slice(0,10);const f=await store.get('u:'+rec.id).catch(()=>null);if(f&&f.cfg&&f.cfg.goal&&!f.cfg.goal.start){f.cfg.goal.start=g.start;await store.set('u:'+rec.id,f).catch(()=>{});}}}d=await getData(rec).catch(()=>({}));cfg.integ=d.integ||cfg.integ||{};
    if(cfg.integ.race&&cfg.cards.some(c=>c.t==='race'))d.race=await races.next(iso()).catch(()=>null);
    let ch=false;for(const c of cfg.cards)if(c.t==='plan'&&!c.base&&d.avg4>0){c.base=Math.round(d.avg4*2)/2;ch=true;}if(ch){const fresh=await store.get('u:'+rec.id);if(fresh){fresh.cfg=cfg;await store.set('u:'+rec.id,fresh);}}}
  // opt-in: cards that need an integration the user has not turned on are not drawn and load nothing
  cfg.cards=cfg.cards.filter(c=>!NEEDS[c.t]||(cfg.integ&&(cfg.integ[NEEDS[c.t]]||(NEEDS[c.t]==='strava'&&(cfg.integ.manual||cfg.integ.intervals)))));
  d.env=await envf(cfg.cards,!!sample).catch(()=>({}));if(!d.oura&&p.get('cfg'))d.oura={score:81,secs:27720};
  // preview only: sample training days (most days, a few missed) so the trained-days grid can be seen before connecting
  if(p.get('cfg')&&!d.days){const t0=Date.now()+19800000;d.days=[];d.dk={run:{},ride:{},swim:{}};for(let i=0;i<400;i++)if(i%5!==3){const k=new Date(t0-i*864e5).toISOString().slice(0,10);d.days.push(k);d.dk.run[k]=4+(i*7)%14;d.dk.ride[k]=15+(i*11)%70;}}
  // Photo look: today's picture at this screen's size; if it cannot be fetched, the wallpaper still draws on a dark ground
  if(cfg.look==='photo'){const [pw,ph]=cfg.phone.split('x').map(Number);d.photo=await require('../lib/photo').get(cfg.photo,pw,ph).catch(()=>null);if(!d.photo)res.setHeader('x-photo','none');}
  res.setHeader('content-type','image/png');res.setHeader('cache-control',(!p.get('cfg')&&!p.get('sample'))?'no-store':'public, s-maxage=900');res.setHeader('x-robots-tag','noindex');
  if(p.get('recap')==='1'){res.setHeader('content-disposition','inline; filename="streakwall-week.png"');return res.end(require('../lib/render').recapPng(cfg,d));}
  const buf=png(cfg,d,undefined,p.get('guide')==='1'&&!!p.get('cfg'));
  res.setHeader('x-dropped-cards',encodeURIComponent(((require('../lib/render').lastDropped)||[]).join('|')));
  res.end(buf);};
