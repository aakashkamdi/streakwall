// GET /wallpaper.png  ->  one link for every wallpaper.
//   mode=streak (default)  your streak/goal wallpaper, needs ?id=YOUR_ID
//   mode=vision            your vision board, needs ?vb=... (made on the Vision board page)
//   mode=quotes            today's quote (style, cat, left=year,month optional)
//   mode=photo             today's NASA or Openverse picture with the quote and countdown lines on top
//   mode=rotate            a different mode each day (IST), from the modes the link has data for. rot=streak,vision,quotes to choose.
// phone=WxH optional, default 1080x2400.
const streak=require('./wallpaper'),quote=require('./quote');const {limit}=require('../lib/rate');const {phoneSize}=require('../lib/util');const vw=require('../lib/vision-wall');
const MODES=['streak','vision','quotes'];
module.exports=async(req,res)=>{const u=new URL(req.url,'http://x'),p=u.searchParams;let mode=p.get('mode')||'streak';
  if(mode==='rotate'){const want=(p.get('rot')||MODES.join(',')).split(',').filter(m=>MODES.includes(m)&&(m!=='streak'||p.get('id'))&&(m!=='vision'||p.get('vb')));
    const l=want.length?want:['quotes'];mode=l[Math.floor((Date.now()+19800000)/864e5)%l.length]}
  if(mode==='quote')mode='quotes';
  // photo: the quote wallpaper over today's picture (src=nasa|openverse|..., theme=...; src=pinterest, theme=user/board)
  if(mode==='photo'){p.set('style','photo');mode='quotes';}
  if(mode==='streak'){if(!p.get('id')){res.statusCode=404;return res.end('missing id')}req.url='/api/wallpaper?id='+encodeURIComponent(p.get('id'));return streak(req,res)}
  if(!p.get('phone'))p.set('phone','1080x2400');
  if(mode==='vision'){if(limit(req,res,'vision',120,60000))return;let b={};try{const s=p.get('vb')||'';if(s.length<6000)b=JSON.parse(Buffer.from(s,'base64url').toString('utf8'))}catch{}
    if(!b||typeof b!=='object'||Array.isArray(b))b={};const [W,H]=phoneSize(p.get('phone')).split('x').map(Number);
    res.setHeader('content-type','image/png');res.setHeader('cache-control','public, max-age=0, s-maxage=900');res.setHeader('x-robots-tag','noindex');return res.end(vw.png(W,H,b))}
  p.delete('mode');req.url='/api/quote?'+p.toString();return quote(req,res)};
