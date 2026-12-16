// POST {id, edit, p:'strava'|'whoop'|'oura', keys?:bool} -> turns the integration off and forgets its tokens (and keys if keys:true)
const {limit}=require('../rate');const {statusOf}=require('../data');const store=require('../store');const {enc,dec,sha,same}=require('../crypto');const {body,json,INTEG}=require('../util');
// cache keys per provider (WHOOP numbers live under w2:, w: is the older key)
const CK={strava:['s3:','s:'],whoop:['w2:','w:','wt:'],oura:['o:'],coros:['c:'],garmin:['g:','gt:'],intervals:['i:']};
module.exports=async(req,res)=>{
  if(limit(req,res,'disconnect',30,600000))return;
  if(req.method!=='POST')return json(res,405,{error:'POST only'});
  const b=await body(req);if(!b)return json(res,413,{error:'too big'});const rec=await store.get('u:'+b.id);
  if(!rec||!same(rec.eh,sha(b.edit||'')))return json(res,403,{error:'bad link'});
  if(!CK[b.p])return json(res,400,{error:'unknown integration'});
  const sec=rec.sec?dec(rec.sec):{};
  if(b.p==='coros'&&sec.coros&&sec.coros.rt){await require('../coros').revoke(sec.coros.rt);delete sec.coros;}
  else if(b.p==='garmin'){delete sec.garmin;}
  else if(b.p==='intervals'){delete sec.intervals;}
  else if(sec[b.p]){if(b.keys)delete sec[b.p];else sec[b.p].rt='';}
  rec.sec=enc(sec);
  const c=rec.cfg;c.integ=c.integ||{};for(const k of INTEG)c.integ[k]=!!c.integ[k];c.integ[b.p]=false;
  await store.set('u:'+rec.id,rec);for(const k of CK[b.p])await store.del(k+rec.id).catch(()=>{});
  json(res,200,{ok:true,integ:c.integ,...statusOf(sec)});};
