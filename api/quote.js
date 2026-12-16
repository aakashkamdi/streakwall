// GET /api/quote?phone=1179x2556&style=mono&cat=all  ->  PNG wallpaper with today's quote (IST).
// quote=0 leaves the quote off the photo style, so a photo wallpaper can carry just the picture or just the countdown.
// Public and stateless: no account, nothing stored. A phone automation fetches this link every morning.
const {Resvg}=require('@resvg/resvg-js');const path=require('path');
const {limit}=require('../lib/rate');const {q,phoneSize}=require('../lib/util');const {pick,CATS}=require('../lib/qpick');
const F=['InstrumentSerif.ttf','Inter-Regular.ttf','Inter-Bold.ttf'].map(f=>path.join(__dirname,'..','fonts',f));
const ST={mono:{a:'#0b0b0c',b:'#0b0b0c',fg:'#f2f0ea',mu:'#8a8a8e'},earth:{a:'#2a2118',b:'#17110c',fg:'#efe3d0',mu:'#a8947a'},mist:{a:'#e9ebee',b:'#d7dbe1',fg:'#16181c',mu:'#6a7079'},blue:{a:'#0b1426',b:'#060a14',fg:'#e6eeff',mu:'#6f86b0'},photo:{a:'#111',b:'#111',fg:'#ffffff',mu:'#e9e5df'}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wrap=(t,max,fs)=>{const cw=fs*0.43,per=Math.max(6,Math.floor(max/cw)),L=[];let c='';for(const w of t.split(' ')){if(c&&(c+' '+w).length>per){L.push(c);c=w}else c=c?c+' '+w:w}if(c)L.push(c);return L};
const MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const lines=p=>{const n=new Date(Date.now()+330*60000),y=n.getUTCFullYear(),m=n.getUTCMonth(),tod=Date.UTC(y,m,n.getUTCDate()),out=[];
  const fmt=(d,l)=>d<0?null:d===0?'Today: '+l:d===1?'1 day left in '+l:d+' days left in '+l;
  for(const h of (p.get('left')||'').split(',').slice(0,2)){let a,b,t;
    if(h==='month'){a=m;b=m+1;t=MN[m]}else if(h==='quarter'){a=m-m%3;b=a+3;t='Q'+(a/3+1)}else if(h==='half'){a=m<6?0:6;b=a+6;t=m<6?'H1':'H2'}else if(h==='year'){a=0;b=12;t=String(y)}else continue;
    if(h!=='year'&&h!=='month')t+=' '+y;if(h==='month')t+=' '+y;
    const x=fmt(Math.round((Date.UTC(y,b,1)-tod)/864e5),t);if(x)out.push(x)}
  for(const g of p.getAll('goal')){const i=g.lastIndexOf(':'),nm=g.slice(0,i).replace(/[^\w .,'&-]/g,'').slice(0,28),d=Date.parse(g.slice(i+1)+'T00:00:00Z');if(i<1||!nm||isNaN(d))continue;const x=fmt(Math.round((d-tod)/864e5),nm);if(x)out.push(x)}
  return out.slice(0,2)};
const svg=(W,H,quote,st,extra,P,withQuote=true)=>{const S=ST[st];
  // A wide canvas, a tablet on its side, gets its own band: the text scales with the short side, and the
  // countdown has to fit between the quote and the credit line instead of running off the bottom.
  const wide=W>H,short=Math.min(W,H),cds=extra||[],cdStep=short*0.05;
  const top=wide?H*0.13:H*0.364,bot=wide?H*0.79:H*0.849,pad=W*0.1,max=W-pad*2;
  let fs=wide?short*0.095:W*0.108,L;
  for(;;){L=wrap(quote.t,max,fs);const need=L.length*fs*1.18+fs*1.5+(wide?cds.length*cdStep:0);
    if(need<=bot-top||fs<(wide?short*0.045:W*0.04))break;fs-=2}
  const lh=fs*1.18,bh=L.length*lh+fs*1.5;let y=top+((bot-top)-bh)/2+fs;
  // The quote is optional on a photo wallpaper; the countdown then sits on its own, lower down.
  let tx='';if(withQuote){for(const l of L){tx+=`<text x="${pad}" y="${y.toFixed(1)}" font-family="Instrument Serif" font-size="${fs.toFixed(1)}" fill="${S.fg}">${esc(l)}</text>`;y+=lh}}
  const au=withQuote?`<text x="${pad}" y="${(y+fs*0.5).toFixed(1)}" font-family="Inter" font-size="${(W*0.03).toFixed(1)}" letter-spacing="${(W*0.004).toFixed(1)}" fill="${S.mu}">${esc(quote.a.toUpperCase())}</text>`:'';
  const cdTop=!withQuote?(wide?H*0.60:H*0.72):(wide?Math.min(y+fs*0.5+short*0.075,H*0.88-Math.max(0,cds.length-1)*cdStep):y+fs*0.5+W*0.075);
  const cd=cds.map((e,i)=>`<text x="${pad}" y="${(cdTop+i*cdStep).toFixed(1)}" font-family="Inter" font-size="${(W*0.026).toFixed(1)}" fill="${S.mu}" fill-opacity="0.75">${esc(e)}</text>`).join('');
  // The scrim follows what is drawn on top: a quote needs it most, a countdown line some, a bare photo little.
  const scrim=withQuote?0.42:((extra||[]).length?0.3:0.12);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${S.a}"/><stop offset="1" stop-color="${S.b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>${P?`<image href="${P.href}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/><rect width="${W}" height="${H}" fill="#000" fill-opacity="${scrim}"/><text x="${W/2}" y="${(H*0.955).toFixed(1)}" font-family="Inter" font-size="${(W*0.016).toFixed(1)}" fill="#fff" fill-opacity=".6" text-anchor="middle">${esc(P.credit)}</text>`:''}${tx}${au}${cd}</svg>`};
module.exports=async(req,res)=>{if(limit(req,res,'quote',120,60000))return;const p=q(req);
  const [W,H]=phoneSize(p.get('phone')).split('x').map(Number);const st=ST[p.get('style')]?p.get('style'):'mono';const cat=CATS.includes(p.get('cat'))?p.get('cat'):'all';
  const quote=pick(cat,Date.now());if(!quote){res.statusCode=404;return res.end('no quote')}
  // photo style: today's NASA or Openverse picture behind the text (a plain dark ground if it cannot be fetched)
  const P=st==='photo'?await require('../lib/photo').get({src:p.get('src'),theme:p.get('theme')},W,H).catch(()=>null):null;
  const withQuote=!['0','off','no'].includes(String(p.get('quote')||'').toLowerCase());
  const buf=new Resvg(svg(W,H,quote,st,lines(p),P,withQuote),{font:{fontFiles:F,loadSystemFonts:false,defaultFontFamily:'Inter'}}).render().asPng();
  res.setHeader('content-type','image/png');res.setHeader('cache-control','public, max-age=0, s-maxage=900');res.setHeader('x-robots-tag','noindex');res.end(buf)};
