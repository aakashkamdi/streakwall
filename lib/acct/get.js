// POST {id, edit} -> settings (never returns secrets or tokens). POST so the edit key never sits in a URL or request log.
const {limit}=require('../rate');const store=require('../store');const {dec,sha,same}=require('../crypto');const {body,json}=require('../util');const {integOf,statusOf}=require('../data');
module.exports=async(req,res)=>{
  if(limit(req,res,'get',60,60000))return;
  if(req.method!=='POST')return json(res,405,{error:'POST only'});
  const b=await body(req);if(!b)return json(res,413,{error:'too big'});const rec=await store.get('u:'+b.id);
  if(!rec||!same(rec.eh,sha(b.edit||'')))return json(res,403,{error:'bad link'});
  const sec=rec.sec?dec(rec.sec):{};
  json(res,200,{id:rec.id,cfg:rec.cfg,rc:!!rec.rch,wd:!!rec.wh,ln:rec.ln||'',integ:integOf(rec,sec),...statusOf(sec)});};
