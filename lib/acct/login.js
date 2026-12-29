// Optional login: a username and password that lead to a setup, so nobody has to keep the edit link. No email, no session.
// POST {id, edit, user, pass} (needs the edit link) sets or changes it. POST {user, pass} -> {id, edit}: logs in.
// Logging in hands back the current edit key and replaces nothing, so every link and every other device keeps working.
const c=require('crypto');const {limit}=require('../rate');const store=require('../store');const {enc,dec,sha,same}=require('../crypto');const {body,json}=require('../util');
// slow scrypt, keyed with the site's own secret: a copy of the stored data cannot be used to guess passwords offline
const hash=(pass,salt)=>new Promise((ok,no)=>c.scrypt(String(pass).normalize('NFKC'),c.createHash('sha256').update('streakwall-login|'+(process.env.ENC_KEY||'dev')+'|'+salt).digest(),32,{N:32768,r:8,p:1,maxmem:96*1024*1024},(e,k)=>e?no(e):ok(k.toString('hex'))));
const TRIES=10,REST=9e5;
module.exports=async(req,res)=>{
  if(limit(req,res,'login',20,600000))return;
  if(req.method!=='POST')return json(res,405,{error:'POST only'});
  const b=await body(req);if(!b)return json(res,413,{error:'too big'});
  const user=String(b.user||'').trim().toLowerCase(),pass=typeof b.pass==='string'?b.pass:'',k='lg:'+user,named=/^[a-z0-9_]{3,24}$/.test(user);
  if(b.id){
    const rec=await store.get('u:'+b.id);if(!rec||!same(rec.eh,sha(b.edit||'')))return json(res,403,{error:'bad link'});
    if(!named)return json(res,400,{error:'Username: 3 to 24 letters, numbers or _.'});
    if(pass.length<10||pass.length>200||new Set(pass).size<5||pass.toLowerCase().includes(user))return json(res,400,{error:'Password: at least 10 characters, not too repetitive, and without your username in it.'});
    const old=await store.get(k);if(old&&old.id!==rec.id)return json(res,409,{error:'That username is taken. Try another.'});
    const salt=c.randomBytes(16).toString('hex');
    await store.set(k,{id:rec.id,salt,ph:await hash(pass,salt),ed:enc(b.edit)});
    const was=rec.ln;rec.ln=user;await store.set('u:'+rec.id,rec);if(was&&was!==user)await store.del('lg:'+was).catch(()=>{});
    return json(res,200,{ok:true,user});}
  const no=()=>json(res,403,{error:'Wrong username or password.'});
  if(!named||!pass||pass.length>200)return no();
  const l=await store.get(k);
  if(l&&l.until>Date.now())return json(res,429,{error:'Too many wrong passwords. Wait 15 minutes and try again.'});
  const ph=await hash(pass,l?l.salt:'none');// same work for an unknown name
  if(!l)return no();
  if(!same(ph,l.ph)){l.bad=(l.bad||0)+1;if(l.bad>=TRIES){l.bad=0;l.until=Date.now()+REST}await store.set(k,l);return no()}
  const edit=dec(l.ed),rec=await store.get('u:'+l.id);if(!rec||rec.ln!==user||!same(rec.eh,sha(edit)))return no();
  if(l.bad||l.until){delete l.bad;delete l.until;await store.set(k,l)}
  json(res,200,{id:rec.id,edit});};
