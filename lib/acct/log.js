// POST {id, edit, op:'list'|'add'|'del', date?, sport?, km?}  -> {days, week, today}
// Manual daily km log for run, ride and swim. Needs the private edit key. Stored with the user's settings.
// op 'done'/'undone' marks a day as done (it lights on the grid); op 'restart' starts a challenge again from today.
const {limit}=require('../rate');const store=require('../store');const {sha,same}=require('../crypto');const {body,json}=require('../util');
const SP=['run','ride','swim'];const iso=t=>new Date(t).toISOString().slice(0,10);
module.exports=async(req,res)=>{
  if(limit(req,res,'log',120,600000))return;
  if(req.method!=='POST')return json(res,405,{error:'POST only'});
  const b=await body(req);if(!b)return json(res,413,{error:'too big'});const rec=await store.get('u:'+b.id);
  if(!rec||!same(rec.eh,sha(b.edit||'')))return json(res,403,{error:'bad link'});
  const n=new Date(Date.now()+330*60000),today=iso(Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate()));
  const log=rec.log&&typeof rec.log==='object'?rec.log:{};
  if(b.op==='done'||b.op==='undone'){const date=/^\d{4}-\d\d-\d\d$/.test(b.date||'')?b.date:today,age=(Date.parse(today)-Date.parse(date))/864e5;
    if(isNaN(age)||age<0||age>90)return json(res,400,{error:'Pick a date from the last 90 days.'});
    if(b.op==='done')(log[date]||(log[date]={})).done=1;else if(log[date]){delete log[date].done;if(!Object.keys(log[date]).length)delete log[date];}
    for(const k of Object.keys(log).sort().slice(0,-400))delete log[k];rec.log=log;await store.set('u:'+rec.id,rec);}
  else if(b.op==='restart'){const g=rec.cfg&&rec.cfg.goal;if(!g||!(g.days>0))return json(res,400,{error:'Only a challenge with a length in days can restart.'});
    g.start=today;rec.cfg.attempt=Math.min(99,(+rec.cfg.attempt||1)+1);await store.set('u:'+rec.id,rec);}
  else if(b.op==='add'||b.op==='del'){
    const date=/^\d{4}-\d\d-\d\d$/.test(b.date||'')?b.date:today,age=(Date.parse(today)-Date.parse(date))/864e5;
    if(isNaN(age)||age<0||age>90)return json(res,400,{error:'Pick a date from the last 90 days.'});
    if(!SP.includes(b.sport))return json(res,400,{error:'Pick run, ride or swim.'});
    if(b.op==='add'){const km=Math.round(+b.km*100)/100;if(!(km>0&&km<=500))return json(res,400,{error:'Enter a distance between 0.1 and 500 km.'});
      const day=log[date]||(log[date]={});day[b.sport]=Math.round(((+day[b.sport]||0)+km)*100)/100;}
    else if(log[date]){delete log[date][b.sport];if(!Object.keys(log[date]).length)delete log[date];}
    for(const k of Object.keys(log).sort().slice(0,-400))delete log[k];
    rec.log=log;await store.set('u:'+rec.id,rec);}
  const ws=Date.parse(today)-((new Date(today).getUTCDay()+6)%7)*864e5,week={run:0,ride:0,swim:0};
  for(const k of Object.keys(log)){const t=Date.parse(k);if(t>=ws)for(const s of SP)week[s]+=+(log[k]&&log[k][s])||0}
  for(const s of SP)week[s]=Math.round(week[s]*100)/100;
  const days=Object.keys(log).sort().reverse().slice(0,14).map(k=>({date:k,run:log[k].run||0,ride:log[k].ride||0,swim:log[k].swim||0}));
  const g=rec.cfg&&rec.cfg.goal||{};json(res,200,{days,week,today,done:!!(log[today]&&log[today].done),attempt:+(rec.cfg&&rec.cfg.attempt)||1,goal:{name:g.name||'',start:g.start||'',days:+g.days||0}});
};
