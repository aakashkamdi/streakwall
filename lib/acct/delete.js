// POST {id, edit} -> deletes the record (settings, keys, tokens) and every cached provider number
const {limit}=require('../rate');const store=require('../store');const {sha,same}=require('../crypto');const {body,json}=require('../util');
// every per-user cache: Strava (s3:, older s:), WHOOP numbers and token (w2:, older w:, wt:), Oura (o:), COROS (c:),
// Garmin numbers and token (g:, gt:). Keep this in step with the cache keys in lib/data.js and lib/garmin.js.
const CACHE=['s3:','s:','w2:','w:','wt:','o:','c:','g:','gt:','i:'];
module.exports=async(req,res)=>{
  if(limit(req,res,'delete',10,600000))return;
  if(req.method!=='POST')return json(res,405,{error:'POST only'});
  const b=await body(req);if(!b)return json(res,413,{error:'too big'});const rec=await store.get('u:'+b.id);
  if(!rec||!same(rec.eh,sha(b.edit||'')))return json(res,403,{error:'bad link'});
  if(rec.wh)await store.del(rec.wh).catch(()=>{});if(rec.ln)await store.del('lg:'+rec.ln).catch(()=>{});if(rec.rch)await store.del('rc:'+rec.rch).catch(()=>{});await store.del('u:'+rec.id);for(const k of CACHE)await store.del(k+rec.id).catch(()=>{});json(res,200,{deleted:true});};
