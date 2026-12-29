// POST {code} -> {id, edit, recovery}: a lost edit link is replaced. The old edit link and the old code stop working.
// POST {word, id} -> {id, edit}: the secret word works only together with that setup's wallpaper id (from the wallpaper
// link the phone already uses), so a guessed word cannot take over some other person's setup.
const {limit}=require('../rate');const store=require('../store');const {rid,sha,same}=require('../crypto');const {body,json}=require('../util');const R=require('../recovery');
// a new edit key also ends the login that was made with the old one
const unlog=async rec=>{if(rec.ln){await store.del('lg:'+rec.ln).catch(()=>{});delete rec.ln}};
module.exports=async(req,res)=>{
  if(limit(req,res,'recover',8,600000))return;
  if(req.method!=='POST')return json(res,405,{error:'POST only'});
  const b=await body(req);if(!b)return json(res,413,{error:'too big'});
  if(b.word!=null&&b.word!==''){
    if(limit(req,res,'recoverword',5,600000))return;
    const w=String(b.word),id=typeof b.id==='string'?b.id.trim():'',no=()=>json(res,403,{error:'That word and wallpaper link do not match.'});
    if(!/^[A-Za-z0-9_-]{8,64}$/.test(id))return json(res,400,{error:'Paste your wallpaper link too. It is in your phone\'s Shortcut or automation.'});
    if(!R.wordOk(w))return no();
    const k=await R.wordKey(w),ix=await store.get(k);if(!ix||!ix.id||!same(ix.id,id))return no();
    const rec=await store.get('u:'+ix.id);if(!rec||rec.wh!==k)return no();
    const edit=rid();rec.eh=sha(edit);await unlog(rec);await store.set('u:'+rec.id,rec);return json(res,200,{id:rec.id,edit});}
  const n=R.norm(b.code),bad=()=>json(res,403,{error:'That code does not match. Check it and try again.'});
  if(n.length!==20)return bad();
  const ix=await store.get(R.key(n));if(!ix||!ix.id)return bad();
  const rec=await store.get('u:'+ix.id);if(!rec||!rec.rch||!same(rec.rch,sha(n)))return bad();
  const edit=rid(),code=R.make();
  await unlog(rec);rec.eh=sha(edit);rec.rch=sha(R.norm(code));
  await store.set('rc:'+rec.rch,{id:rec.id});await store.set('u:'+rec.id,rec);await store.del('rc:'+sha(n)).catch(()=>{});
  json(res,200,{id:rec.id,edit,recovery:code});};
