const {Resvg}=require('@resvg/resvg-js');const path=require('path');
const fontFiles=['Inter-Light.ttf','Inter-Regular.ttf','Inter-Bold.ttf','Inter-ExtraBold.ttf'].map(f=>path.join(__dirname,'..','fonts',f));
// Fraunces and Inter load only for the light looks: any loaded font can fill in a missing character (for example a rupee
// sign), so loading them everywhere would change how existing wallpapers draw such characters.
const fontFilesLight=fontFiles;
// the serif loads only for the looks that use it, so other looks draw unusual characters exactly as before
const fontFilesSerif=fontFiles.concat(path.join(__dirname,'..','fonts','InstrumentSerif.ttf'));
// Day-grid layout. smart: pick a column count that leaves no short last row (or a single dot), and centre what is left.
// centre: keep the usual columns, centre a short last row. left: plain rows.
function gridLay(cells,cols0,mode){let cols=cols0;
  if(mode==='smart'&&cells>10){let best=1e9;for(let c=Math.max(3,cols0-5);c<=Math.min(cells,cols0+5);c++){const rem=cells%c,sc=(rem===0?0:rem===1?1:(c-rem)/c*10)+Math.abs(c-cols0)*0.15;if(sc<best){best=sc;cols=c}}}
  const rows=Math.ceil(cells/cols),last=cells-(rows-1)*cols;
  return{cols,rows,off:(i,pit)=>mode!=='left'&&last>1&&Math.floor(i/cols)===rows-1?(cols-last)*pit/2:0}}
const ACC={grid:'#9dc783',count:'#ff4326',ring:'#ff6f91',board:'#9dc783',stride:'#ff4326',minimal:'#9dc783',dots:'#9dc783',quiet:'#e9e6df',line:'#e9e6df',volt:'#d7ff3a',editorial:'#111111',track:'#ffffff',photo:'#ffffff',noir:'#e5383b'};
const ACCENTS={green:'#9dc783',red:'#ff4326',blue:'#3d8bff',amber:'#ffb020',violet:'#a77bff'};
// Signboard and stride: the original black ground with the grid look's green and the countdown look's red.
// Stats and cards use the normal dark drawing code; only their fonts change (and cards get rounded corners), and the
// extra fonts load only for these two looks, so grid, countdown and ring stay exactly as they were.
const THEME={
 board:{rx:14,font:{'Space Mono':'Inter','Anton':'Fraunces'},sw:{}},
 stride:{rx:14,font:{'Space Mono':'Inter'},sw:{'#0e140b':'#160b08'}},
 // quiet and line: cards as thin outlines on pure black, nothing louder than the numbers
 quiet:{rx:0,font:{'Anton':'Instrument Serif'},sw:{'#101010':'#000000','#262626':'#1c1c1c','#0e140b':'#000000','#222':'#1c1c1c'}},
 line:{rx:0,font:{'Anton':'Instrument Serif'},sw:{'#101010':'#000000','#262626':'#1c1c1c','#0e140b':'#000000','#222':'#1c1c1c'}},
 volt:{rx:0,font:{},sw:{'#0e140b':'#0b0b0b','#262626':'#2a2a2a'}},
 // editorial: a light page, so the dark card colours flip to ink on cream
 editorial:{rx:0,font:{'Anton':'Instrument Serif'},sw:{'#101010':'#f1ece3','#262626':'#111111','#777':'#6b655c','#fff':'#111111','#222':'#d6cfc2','#9a9791':'#4a463f','#d9d6cf':'#111111','#8a8782':'#4a463f','#555':'#8a8379','#666':'#8a8379','#444':'#8a8379','#0e140b':'#f1ece3','#ff4326':'#111111','#3b4a33':'#bdb5a6'}},
 // noir: thin outlines on black, the red kept for the few things that matter
 noir:{rx:0,font:{},sw:{'#101010':'#000000','#262626':'#1f1f1f','#0e140b':'#000000','#222':'#1a1a1a'}},
 track:{rx:18,font:{},sw:{'#101010':'#0c0c0c','#0e140b':'#0c0c0c'}},
 // photo: see-through dark cards so the picture shows behind them
 photo:{rx:22,glass:true,font:{},sw:{'#101010':'#000000','#0e140b':'#000000','#262626':'#ffffff'}}};
const WD=['SUN','MON','TUE','WED','THU','FRI','SAT'];
const {plan}=require('./plan');
const MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const DAY=86400000;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const utc=(s)=>{const [y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)};
const fmt=ms=>{const d=new Date(ms);return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`};
const QUOTES=require('./quotes.json').filter(q=>!q.hold);
const LINES=require('./lines.json');const GEN=require('./gen');
// seed = the date and the card, so a quote stays the same all day
const pickQuote=(tone,sport,seed)=>{const l=QUOTES.filter(q=>(tone==='any'||q.tone.includes(tone))&&(!sport||sport==='any'||q.sport===sport||q.sport==='any'));return l.length?l[parseInt(require('crypto').createHash('md5').update(seed).digest('hex').slice(0,8),16)%l.length]:null;};
const wrapQ=(s,n)=>{const out=[];let cur='';for(const w of s.split(' ')){if(cur&&(cur+' '+w).length>n){out.push(cur);cur=w;}else cur=cur?cur+' '+w:w;}if(cur)out.push(cur);return out;};
// how progress reads on a goal card: km left (default), percent, or nothing extra (the done / total already shows)
const prog=(v,tg,m)=>m==='total'?'':m==='pct'?Math.round(v/tg*100)+'%':v>=tg?'DONE':(tg-v).toFixed(1)+' LEFT';
// cfg: cleaned config. d: {recovery,sleep,strain,weekKm,periodKm:{week,month,year}, connected:bool}
// Sun card: show the NEXT sunrise and sunset, never past ones. Uses the place's own clock (e.off = its UTC offset in seconds)
// and the 3 days of times saved with it. Before sunrise: today's pair. After sunrise: today's sunset and tomorrow's sunrise.
// After sunset: tomorrow's pair. Falls back to the old single day when the extra days are missing.
// clock times on the wallpaper are 12-hour (6:42 AM) by default
const f12=h=>{if(!h)return '--:--';const H=+h.slice(0,2),m=h.slice(3,5);return ((H%12)||12)+':'+m+' '+(H<12?'AM':'PM')};
const mins=h=>+h.slice(0,2)*60+ +h.slice(3);
function sunNext(e,nowMs){
  if(!e||!e.days||e.off==null)return{rise:e&&e.rise,set:e&&e.set,rt:'',st:'',same:true};
  const ld=new Date(nowMs+e.off*1000).toISOString();const day=ld.slice(0,10),lm=mins(ld.slice(11,16));
  const i=e.days.findIndex(x=>x.d===day);if(i<0)return{rise:e.rise,set:e.set,rt:'',st:'',same:true};
  const a=e.days[i],b=e.days[i+1];
  if(!a.rise||!a.set)return{rise:e.rise,set:e.set,rt:'',st:'',same:true};
  if(lm<mins(a.rise))return{rise:a.rise,set:a.set,rt:'',st:'',same:true};
  if(!b||!b.rise||!b.set)return{rise:a.rise,set:a.set,rt:'',st:'',same:true};
  if(lm<mins(a.set))return{rise:b.rise,set:a.set,rt:' \u00b7 TMRW',st:'',same:false,sf:true};
  return{rise:b.rise,set:b.set,rt:' \u00b7 TMRW',st:' \u00b7 TMRW',same:true};}
function svg(cfg,d,now=new Date(),guide=false){
  d=d||{};const AC=['grid','count','minimal','dots','quiet','line'].includes(cfg.look)&&ACCENTS[cfg.accent]?cfg.accent:'';const A=AC?ACCENTS[AC]:ACC[cfg.look];const [W,H]=cfg.phone.split('x').map(Number);const s=W/1179;
  const n=new Date(now.getTime()+330*60000);const today=Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate());
  const o=[];const t=(x,y,txt,f,z,c,e='')=>o.push(`<text x="${x}" y="${y}" font-family="${f}" font-size="${z}" fill="${c}" ${e}>${esc(txt)}</text>`);
  const bg=cfg.look==='count'||cfg.look==='stride'||cfg.look==='volt'?'#050505':cfg.look==='quiet'||cfg.look==='line'||cfg.look==='noir'?'#000000':cfg.look==='editorial'?'#f1ece3':'#0a0a0a';// Wider screens than a phone (iPad): keep the phone layout's height and widen the canvas at both sides, so nothing is cut
  // off and the design sits centred. Phones are unchanged: these strings are exactly the old ones there.
  const wide=H/W<2556/1179,VH=wide?2556:1179*H/W,Wv=wide?Math.round(2556*W/H):1179,x0=wide?-Math.round((Wv-1179)/2):0;
  const VB=wide?`${x0} 0 ${Wv} ${VH}`:`0 0 1179 ${VH}`,BGR=wide?`x="${x0}" width="${Wv}" height="${VH}"`:`width="1179" height="${VH}"`;const RCY=1312;// ring look: ring centre
  if(cfg.look==='ring')o.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${VB}"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120a14"/><stop offset=".55" stop-color="#0a070b"/><stop offset="1" stop-color="#050405"/></linearGradient><radialGradient id="glow" cx="589.5" cy="${RCY}" r="540" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff4f8b" stop-opacity=".26"/><stop offset=".55" stop-color="#ff7a59" stop-opacity=".07"/><stop offset="1" stop-color="#ff7a59" stop-opacity="0"/></radialGradient><linearGradient id="arc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb36b"/><stop offset=".5" stop-color="#ff6f91"/><stop offset="1" stop-color="#e0459b"/></linearGradient></defs><rect ${BGR} fill="url(#bg)"/><rect ${BGR} fill="url(#glow)"/>`);
    else if(cfg.look==='track'){const vx=589.5,vy=1060,L=[];for(let k=-4;k<=4;k++)L.push(`<line x1="${(vx+k*70).toFixed(0)}" y1="${vy}" x2="${(vx+k*520).toFixed(0)}" y2="${VH}" stroke="#ffffff" stroke-opacity=".35" stroke-width="${k%4?3:5}"/>`);
      o.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${VB}"><defs><linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="1"/><stop offset=".35" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity=".78"/></linearGradient></defs><rect ${BGR} fill="#0a0a0a"/><polygon points="${vx-280},${vy} ${vx+280},${vy} ${vx+2080},${VH} ${vx-2080},${VH}" fill="#a8442c"/><rect x="${x0}" y="${vy-2}" width="${Wv}" height="2" fill="#ffffff" fill-opacity=".25"/>${L.join('')}<rect ${BGR} fill="url(#wash)"/>`);}
    else if(cfg.look==='photo'){const P=d.photo;o.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${VB}"><defs><linearGradient id="pw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".3" stop-color="#000" stop-opacity=".2"/><stop offset=".55" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></linearGradient></defs><rect ${BGR} fill="#111"/>${P?`<image href="${P.href}" x="${x0}" y="0" width="${Wv}" height="${VH}" preserveAspectRatio="xMidYMid slice"/>`:''}<rect ${BGR} fill="url(#pw)"/>`);
      if(P)t(589.5,VH-110,P.credit,'Inter',18,'#ffffff','text-anchor="middle" fill-opacity="0.6" letter-spacing="1"');}
    else o.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${VB}"><rect ${BGR} fill="${bg}"/>`);
  const g=cfg.goal;const dm=g.days>0&&g.start;const sMon=dm?(()=>{const u=utc(g.start);return u+((8-new Date(u).getUTCDay())%7)*DAY})():0;const target=dm?sMon+(g.days-1)*DAY:(g.date?utc(g.date):null);const left=target==null?null:Math.max(0,Math.round((target-today)/DAY));
  const start=dm?sMon:g.start?utc(g.start):(target?target-120*DAY:today);
  const total=dm?g.days:Math.max(1,Math.round(((target||today)-start)/DAY)+1);const done=Math.max(0,Math.min(total,Math.round((today-start)/DAY)+1));
  let y;
  const name=g.name.toUpperCase();
  const caption=()=>dm?(today<start?'Prep, starts Mon '+fmt(start).replace(/ (\w)(\w+)/,(m,a,b)=>' '+a+b.toLowerCase()):'Day '+done+' of '+total)+', ends '+fmt(target).toLowerCase().replace(/^(\d+) (\w)/,(m,a,b)=>a+' '+b.toUpperCase())+' '+new Date(target).getUTCFullYear():(left==null?'':left+' days to go, '+fmt(target).toLowerCase().replace(/^(\d+) (\w)/,(m,a,b)=>a+' '+b.toUpperCase())+' '+new Date(target).getUTCFullYear());
  if(cfg.look==='grid'){
    t(90,930,name,'Anton',name.length>13?100:130,'#fff');
    t(90,1000,dm?(today<start?'Prep, starts Mon '+fmt(start).replace(/ (\w)(\w+)/,(m,a,b)=>' '+a+b.toLowerCase()):'Day '+done+' of '+total)+', ends '+fmt(target).toLowerCase().replace(/^(\d+) (\w)/,(m,a,b)=>a+' '+b.toUpperCase())+' '+new Date(target).getUTCFullYear():(left==null?'':left+' days to go, '+fmt(target).toLowerCase().replace(/^(\d+) (\w)/,(m,a,b)=>a+' '+b.toUpperCase())+' '+new Date(target).getUTCFullYear()),'Instrument Serif',52,'#d9d6cf','font-style="italic"');
    // grid, at most ~150 cells, cells ~ 26px
    // adaptive: few cells render big on one row or two, many cells shrink and wrap into a wide block
    const cells=Math.min(total,400);const dn=Math.round(done/total*cells);
    const cols=cells<=10?cells:Math.min(cells,Math.ceil(Math.sqrt(cells*4)));
    const GL=gridLay(cells,cols,cfg.gridlay||'smart'),gc=GL.cols;const sz=Math.min(110,Math.floor(999/(gc+0.25*(gc-1)))),pit=Math.round(sz*1.25),rx=Math.round(sz*0.16),sw=sz>=40?3:2;
    const DS=cfg.fill==='trained'&&cells===total&&Array.isArray(d.days)?new Set(d.days):null,iso=ms=>new Date(ms).toISOString().slice(0,10);
    for(let i=0;i<cells;i++){const c=i%gc,r=Math.floor(i/gc);const f=i<dn-1?A:i===dn-1?(AC&&AC!=='red'?'#fff':'#ff4326'):'none';const st=i>=dn?` stroke="#333" stroke-width="${sw}"`:'';const fo=DS&&i<dn-1&&!DS.has(iso(start+i*DAY))?' fill-opacity="0.16"':'';o.push(`<rect x="${90+c*pit+GL.off(i,pit)}" y="${1040+r*pit}" width="${sz}" height="${sz}" rx="${rx}" fill="${f}"${fo}${st}/>`);}
    y=1040+GL.rows*pit+70;
    if(DS){let k=DS.has(iso(today))?today:today-DAY,run=0;while(k>=start&&DS.has(iso(k))){run++;k-=DAY}
      let tr=0;for(let i=0;i<dn;i++)if(DS.has(iso(start+i*DAY)))tr++;
      t(90,y-14,'STREAK '+run+' DAY'+(run===1?'':'S')+'  \u00b7  '+tr+' OF '+dn+' DAYS TRAINED','Space Mono',26,A,'letter-spacing="4" font-weight="700"');y+=40;}
  }else if(cfg.look==='ring'){
    // progress ring: gradient arc on a soft glow, days left in the middle, a bright dot marking today
    const cx=589.5,cy=RCY,R=250,C=2*Math.PI*R,f=Math.max(0,Math.min(1,done/total));
    t(cx,930,name,'Anton',name.length>13?84:104,'#fbf3f5','text-anchor="middle" letter-spacing="2"');
    t(cx,992,caption(),'Instrument Serif',46,'#e9c9d2','text-anchor="middle" font-style="italic"');
    o.push(`<circle cx="${cx}" cy="${cy}" r="${R+46}" fill="none" stroke="#ffffff" stroke-opacity=".10" stroke-width="2" stroke-dasharray="2 16"/>`);
    o.push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#2a1a24" stroke-width="34"/>`);
    if(f>0)o.push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="url(#arc)" stroke-width="34" stroke-linecap="round" stroke-dasharray="${(C*f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`);
    const an=-Math.PI/2+2*Math.PI*f,dx=cx+R*Math.cos(an),dy=cy+R*Math.sin(an);
    o.push(`<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="26" fill="#ff6f91" fill-opacity=".25"/><circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="12" fill="#fff"/>`);
    const big=left==null?String(done):String(left);
    t(cx,cy+58,big,'Anton',big.length>3?160:205,'#fff8f6','text-anchor="middle"');
    t(cx,cy+112,(left==null?'DAYS IN':'DAYS TO GO')+'  \u00b7  '+Math.round(f*100)+'%','Space Mono',26,'#d8a9b8','text-anchor="middle" letter-spacing="8"');
    y=cy+R+100;
  }else if(cfg.look==='board'){
    // a tilted green signboard with a hard red shadow, then a day grid in shades of green with today in red
    const INK='#0a0a0a',GR='#9dc783',RD='#ff4326',K=['#9dc783','#86b56c','#b3d69e','#6f9a5a'];
    t(90,860,WD[n.getUTCDay()]+' '+n.getUTCDate()+' '+MON[n.getUTCMonth()],'Inter',26,GR,'letter-spacing="6"');
    const sx=90,sy=890,sw=999,sh=230,rot=`rotate(-2 ${sx+sw/2} ${sy+sh/2})`;
    o.push(`<g transform="${rot}"><rect x="${sx+16}" y="${sy+16}" width="${sw}" height="${sh}" rx="18" fill="${RD}"/><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="18" fill="${GR}" stroke="#050505" stroke-width="6"/>`);
    t(sx+sw/2,sy+128,g.name,'Fraunces',g.name.length<=10?104:g.name.length<=16?80:60,INK,'text-anchor="middle"');
    t(sx+sw/2,sy+188,caption().toUpperCase(),'Inter',26,INK,'text-anchor="middle" letter-spacing="3"');o.push('</g>');
    const cells=Math.min(total,90),GL=gridLay(cells,15,cfg.gridlay||'smart'),cols=GL.cols,pit=66,sz=54,dn=Math.round(done/total*cells),gy=1190;
    for(let i=0;i<cells;i++){const c=i%cols,r=Math.floor(i/cols),x=90+c*pit+GL.off(i,pit),yy=gy+r*pit;
      if(i<dn-1)o.push(`<rect x="${x}" y="${yy}" width="${sz}" height="${sz}" rx="10" fill="${K[(c+r)%4]}"/>`);
      else if(i===dn-1)o.push(`<rect x="${x}" y="${yy}" width="${sz}" height="${sz}" rx="10" fill="${RD}"/><circle cx="${x+sz/2}" cy="${yy+sz/2}" r="9" fill="${INK}"/>`);
      else o.push(`<rect x="${x+1.5}" y="${yy+1.5}" width="${sz-3}" height="${sz-3}" rx="10" fill="none" stroke="#333" stroke-width="3"/>`);}
    y=gy+Math.ceil(cells/cols)*pit+50;
  }else if(cfg.look==='stride'){
    // slanted headline, a big countdown with a red marker stroke behind it, and a START to GOAL route bar
    const INK='#f1efeb',MAR='#ff4326',SAF='#ff4326',ASH='#8f8b84',sk=x=>`transform="skewX(-10)" `+x;
    o.push(`<rect x="90" y="836" width="64" height="10" fill="${SAF}"/>`);
    t(174,848,WD[n.getUTCDay()]+' '+n.getUTCDate()+' '+MON[n.getUTCMonth()]+'  \u00b7  PUNE','Inter',26,INK,'letter-spacing="6"');
    // skewX shifts text left by y*tan(10deg); move x right by the same amount so it lines up at 90
    const sh=yy=>Math.round(yy*Math.tan(Math.PI/18));
    t(90+sh(1010),1010,name,'Anton',name.length>13?96:124,INK,sk(''));
    const ds=String(left==null?done:left),dw=ds.length*152;
    // the marker sits behind the lower part of the number; skewX moves it left by its own centre height, so add that back
    o.push(`<rect x="${90+sh(1300)-10}" y="1262" width="${dw+56}" height="78" fill="${SAF}" transform="skewX(-10)"/>`);
    t(90+sh(1330),1330,ds,'Anton',300,INK,sk(''));
    t(90+sh(1330)+dw+70,1330,left==null?'DAYS IN':'DAYS TO GO','Anton',84,MAR,sk(''));
    t(90,1400,(target?fmt(target)+' '+new Date(target).getUTCFullYear()+'  \u00b7  ':'')+Math.round(Math.max(0,Math.min(1,done/total))*100)+'% OF THE WAY','Inter',28,ASH,'letter-spacing="3"');
    const f=Math.max(0,Math.min(1,done/total)),rx0=90,rw=999,ry=1470;
    o.push(`<rect x="${rx0}" y="${ry-8}" width="${rw}" height="16" rx="8" fill="#1c1c1c"/>`);
    for(let k=1;k<10;k++)o.push(`<rect x="${rx0+rw*k/10-1.5}" y="${ry+18}" width="3" height="${k===5?18:10}" fill="#333"/>`);
    if(f>0)o.push(`<rect x="${rx0}" y="${ry-8}" width="${Math.max(16,rw*f)}" height="16" rx="8" fill="${MAR}"/>`);
    o.push(`<circle cx="${rx0+rw*f}" cy="${ry}" r="22" fill="${SAF}" stroke="${INK}" stroke-width="5"/>`);
    t(rx0,ry+64,'START','Inter',20,ASH,'letter-spacing="4"');t(rx0+rw,ry+64,'GOAL','Inter',20,ASH,'text-anchor="end" letter-spacing="4"');
    y=ry+120;
  }else if(cfg.look==='noir'){
    // noir: a giant outlined day count running off the right edge, the goal set vertically, one red line for today
    const f=Math.max(0,Math.min(1,done/total)),big=left==null?String(done):String(left),R='#e5383b',fs=big.length>2?620:880;
    t(150,1700,name,'Inter',26,'#8a8884','transform="rotate(-90 150 1700)" letter-spacing="16" font-weight="500" data-keep="1"');
    t(210,1560,big,'Inter',fs,'#ece9e2','stroke="#ece9e2" stroke-width="5" stroke-linejoin="round" font-weight="800" letter-spacing="-30" data-keep="1"');t(210,1560,big,'Inter',fs,'#000000','font-weight="800" letter-spacing="-30" data-keep="1"');
    o.push(`<rect x="210" y="1640" width="879" height="1" fill="#2a2a2a"/><rect x="210" y="1640" width="${(879*f).toFixed(1)}" height="1" fill="${R}"/><circle cx="${(210+879*f).toFixed(1)}" cy="1640.5" r="7" fill="${R}"/>`);
    t(210,1700,left==null?'DAYS IN':left===1?'DAY TO GO':'DAYS TO GO','Inter',22,'#ece9e2','letter-spacing="10" font-weight="600" data-keep="1"');
    t(1089,1700,target?(fmt(target)+' '+new Date(target).getUTCFullYear()):'','Inter',22,'#6b6964','text-anchor="end" letter-spacing="6" font-weight="400" data-keep="1"');
    y=1780;
  }else if(cfg.look==='volt'){
    // volt: sporty and loud. Heavy slanted type, one bright colour, a thick bar. skewX moves text left by y*tan(10deg); add it back.
    const f=Math.max(0,Math.min(1,done/total)),big=left==null?String(done):String(left),sk=yy=>Math.round(yy*Math.tan(Math.PI/18)),V='#d7ff3a';
    o.push(`<rect x="${90+sk(880)}" y="852" width="14" height="56" fill="${V}" transform="skewX(-10)"/>`);
    t(126+sk(900),900,name,'Inter',name.length>14?48:60,'#ffffff','font-weight="800" letter-spacing="1" transform="skewX(-10)" data-keep="1"');
    const fs=big.length>3?300:big.length>2?360:420;t(78+sk(1330),1330,big,'Inter',fs,V,'font-weight="800" letter-spacing="-14" transform="skewX(-10)" data-keep="1"');
    t(90+sk(1420),1420,left==null?'DAYS IN':left===1?'DAY TO GO':'DAYS TO GO','Inter',78,'#ffffff','font-weight="800" letter-spacing="-1" transform="skewX(-10)" data-keep="1"');
    o.push(`<rect x="90" y="1468" width="999" height="20" fill="#1f1f1f"/><rect x="90" y="1468" width="${(999*f).toFixed(1)}" height="20" fill="${V}"/>`);
    t(90,1530,target?(fmt(target)+' '+new Date(target).getUTCFullYear()):'','Inter',24,'#9a9a9a','letter-spacing="4" font-weight="600" data-keep="1"');t(1089,1530,Math.round(f*100)+'%','Inter',24,V,'text-anchor="end" letter-spacing="4" font-weight="800" data-keep="1"');
    y=1610;
  }else if(cfg.look==='editorial'){
    // editorial: a magazine page. Masthead rule, a large serif title, a giant serif number, small capitals
    const f=Math.max(0,Math.min(1,done/total)),big=left==null?String(done):String(left),INK='#111111';
    t(90,826,'N\u00ba '+(dm?done:Math.max(1,done)),'Inter',20,INK,'letter-spacing="6" font-weight="600" data-keep="1"');t(1089,826,WD[n.getUTCDay()]+' '+n.getUTCDate()+' '+MON[n.getUTCMonth()],'Inter',20,INK,'text-anchor="end" letter-spacing="6" font-weight="600" data-keep="1"');
    o.push(`<rect x="90" y="846" width="999" height="3" fill="${INK}"/>`);
    t(90,980,g.name,'Instrument Serif',g.name.length>16?96:g.name.length>11?118:140,INK,'letter-spacing="-2" data-keep="1"');
    o.push(`<rect x="90" y="1022" width="999" height="1" fill="${INK}"/>`);
    t(80,1390,big,'Instrument Serif',big.length>3?300:380,INK,'letter-spacing="-8" data-keep="1"');
    const tx=90+big.length*(big.length>3?300:380)*0.5+40;t(tx,1250,left==null?'days in':left===1?'day to go':'days to go','Instrument Serif',64,INK,'data-keep="1"');
    t(tx,1300,target?'UNTIL '+fmt(target)+' '+new Date(target).getUTCFullYear():'','Inter',20,'#4a463f','letter-spacing="5" font-weight="600" data-keep="1"');
    o.push(`<rect x="90" y="1440" width="999" height="1" fill="${INK}"/><rect x="90" y="1437" width="${(999*f).toFixed(1)}" height="7" fill="${INK}"/>`);
    t(90,1490,'PROGRESS','Inter',18,'#4a463f','letter-spacing="6" font-weight="600" data-keep="1"');t(1089,1490,Math.round(f*100)+' PER CENT','Inter',18,INK,'text-anchor="end" letter-spacing="6" font-weight="700" data-keep="1"');
    y=1570;
  }else if(cfg.look==='track'||cfg.look==='photo'){
    // track: white type over a darkened running track
    const f=Math.max(0,Math.min(1,done/total)),big=left==null?String(done):String(left);
    t(90,940,name,'Inter',name.length>13?80:100,'#ffffff','font-weight="800" letter-spacing="-2" data-keep="1"');
    t(90,995,target?fmt(target)+' '+new Date(target).getUTCFullYear():'','Inter',30,'#e8e2dc','letter-spacing="3" font-weight="500" data-keep="1"');
    t(80,1320,big,'Inter',big.length>3?280:340,'#ffffff','font-weight="800" letter-spacing="-12" data-keep="1"');
    t(90,1390,left==null?'DAYS IN':left===1?'DAY TO GO':'DAYS TO GO','Inter',34,'#ffffff','letter-spacing="12" font-weight="700" data-keep="1"');
    o.push(`<rect x="90" y="1440" width="999" height="10" rx="5" fill="#ffffff" fill-opacity=".22"/><rect x="90" y="1440" width="${Math.max(10,999*f).toFixed(1)}" height="10" rx="5" fill="#ffffff"/>`);
    y=1530;
  }else if(cfg.look==='quiet'){
    // quiet: a serif number in empty space, a few words, one hairline, the date
    const cx=589.5,f=Math.max(0,Math.min(1,done/total)),big=left==null?String(done):String(left);
    t(cx,900,name,'Inter',24,'#8a8884','text-anchor="middle" letter-spacing="10" font-weight="300"');
    t(cx,1250,big,'Instrument Serif',big.length>3?260:330,'#f2f0ea','text-anchor="middle" data-keep="1"');
    t(cx,1335,left==null?'days in':left===1?'day to go':'days to go','Instrument Serif',54,'#8a8884','text-anchor="middle" data-keep="1"');
    o.push(`<rect x="${cx-180}" y="1420" width="360" height="1.5" fill="#262626"/><rect x="${cx-180}" y="1420" width="${(360*f).toFixed(1)}" height="1.5" fill="${A}"/>`);
    t(cx,1490,dm?'DAY '+done+' OF '+total:target?fmt(target)+' '+new Date(target).getUTCFullYear():'','Inter',22,'#5c5a57','text-anchor="middle" letter-spacing="6" font-weight="300"');
    y=1580;
  }else if(cfg.look==='line'){
    // line: the goal in light type, one line from start to goal, a single dot for today
    const f=Math.max(0,Math.min(1,done/total)),dx=90+999*f,ly=1190,lab=(left==null?done:left)+(left==null?' days in':left===1?' day to go':' days to go');
    t(90,960,g.name,'Inter',name.length>16?54:68,'#f2f0ea','font-weight="300" letter-spacing="-1"');
    t(90,1015,dm?'Day '+done+' of '+total:target?fmt(target)+' '+new Date(target).getUTCFullYear():'','Inter',26,'#6f6d69','font-weight="300" letter-spacing="1"');
    o.push(`<rect x="90" y="${ly}" width="999" height="1.5" fill="#262626"/><rect x="90" y="${ly}" width="${(999*f).toFixed(1)}" height="1.5" fill="${A}"/><circle cx="${dx.toFixed(1)}" cy="${ly+0.75}" r="8" fill="${A}"/><rect x="1088" y="${ly-10}" width="1.5" height="21" fill="#3a3a3a"/>`);
    t(Math.min(Math.max(dx,90),1089),ly-34,lab,'Inter',28,'#f2f0ea',(dx<300?'':dx>880?'text-anchor="end"':'text-anchor="middle"')+' font-weight="400"');
    t(90,ly+56,fmt(start).toUpperCase(),'Inter',20,'#5c5a57','letter-spacing="4" font-weight="300"');t(1089,ly+56,target?fmt(target).toUpperCase():'','Inter',20,'#5c5a57','text-anchor="end" letter-spacing="4" font-weight="300"');
    y=1330;
  }else if(cfg.look==='minimal'){
    // minimal: the goal in small spaced capitals, a very large centred day count, a hairline of progress with today's dot
    const cx=589.5,f=Math.max(0,Math.min(1,done/total)),big=left==null?String(done):String(left);
    t(cx,900,name,'Inter',name.length>16?30:36,'#bdbab3','text-anchor="middle" letter-spacing="12" font-weight="600"');
    t(cx,1290,big,'Inter',big.length>3?280:big.length>2?340:400,'#f6f4ef','text-anchor="middle" font-weight="800" letter-spacing="-8"');
    t(cx,1362,(left==null?'DAYS IN':left===1?'DAY TO GO':'DAYS TO GO'),'Inter',28,A,'text-anchor="middle" letter-spacing="14" font-weight="700"');
    const lx=290,lw=600,ly=1450;o.push(`<rect x="${lx}" y="${ly}" width="${lw}" height="3" rx="1.5" fill="#262626"/><rect x="${lx}" y="${ly}" width="${(lw*f).toFixed(1)}" height="3" rx="1.5" fill="${A}"/><circle cx="${(lx+lw*f).toFixed(1)}" cy="${ly+1.5}" r="9" fill="${A}"/>`);
    t(cx,1510,dm?'Day '+done+' of '+total:target?fmt(target)+' '+new Date(target).getUTCFullYear():'','Inter',30,'#7a7772','text-anchor="middle" font-weight="300" letter-spacing="2"');
    y=1590;
  }else if(cfg.look==='dots'){
    // dots: the goal period as small circles; past days solid, today larger in the accent, the goal day ringed
    t(90,930,name,'Inter',name.length>13?84:104,'#f6f4ef','font-weight="800" letter-spacing="-2"');
    t(90,992,caption(),'Inter',36,'#8f8b84','font-weight="300"');
    const cells=Math.min(total,400),dn=Math.round(done/total*cells),GL=gridLay(cells,cells<=14?cells:Math.min(20,Math.max(10,Math.ceil(Math.sqrt(cells*2.2)))),'smart'),cols=GL.cols,pit=Math.min(110,Math.floor(999/cols)),r0=Math.max(5,Math.round(pit*0.22));
    for(let i=0;i<cells;i++){const c=i%cols,r=Math.floor(i/cols),x=90+c*pit+pit/2+GL.off(i,pit),yy=1060+r*pit+pit/2;
      if(i===dn-1)o.push(`<circle cx="${x}" cy="${yy}" r="${Math.round(r0*1.7)}" fill="${A}"/>`);
      else if(i<dn-1)o.push(`<circle cx="${x}" cy="${yy}" r="${r0}" fill="#e9e6df"/>`);
      else if(i===cells-1)o.push(`<circle cx="${x}" cy="${yy}" r="${Math.round(r0*1.5)}" fill="none" stroke="${A}" stroke-width="3"/>`);
      else o.push(`<circle cx="${x}" cy="${yy}" r="${r0}" fill="#2a2a2a"/>`);}
    y=1060+GL.rows*pit+60;
  }else{
    o.push(wide?`<polygon points="${x0},${(880+120*(-x0)/1179).toFixed(0)} ${x0+Wv},${(760-120*(-x0)/1179).toFixed(0)} ${x0+Wv},${(810-120*(-x0)/1179).toFixed(0)} ${x0},${(930+120*(-x0)/1179).toFixed(0)}" fill="${A}"/>`:`<polygon points="0,880 1179,760 1179,810 0,930" fill="${A}"/>`);
    t(90,1000,name,'Anton',name.length>13?90:110,'#f1efeb');
    t(90,1055,(target?fmt(target)+' '+new Date(target).getUTCFullYear():''),'Space Mono',34,A,'letter-spacing="6"');
    const ds=String(left==null?'-':left);t(90,1420,ds,'Anton',300,'#f1efeb');t(90+ds.length*146+30,1420,'DAYS','Anton',90,A);t(90,1470,'TO GO','Space Mono',32,'#7a7772','letter-spacing="10"');
    o.push(`<rect x="90" y="1505" width="999" height="26" fill="#1c1c1c"/><rect x="90" y="1505" width="${999*done/total}" height="26" fill="${A}"/>`);
    y=1570;
  }
  if(cfg.finalweek&&left!=null&&left<=7&&!(dm&&today<start)){t(90,y+30,left===0?'TODAY IS THE DAY':'FINAL WEEK  \u00b7  '+left+' DAY'+(left===1?'':'S')+' LEFT','Space Mono',28,A,'letter-spacing="6" font-weight="700"');y+=60;}
  const hEnd=o.length;
  if(d.connected){
    const it=[[d.garmin&&!d.coros&&d.strain==null?'BATTERY':'RECOVERY',d.recovery!=null?d.recovery+'%':'--'],['SLEEP',d.sleep!=null?d.sleep+'%':'--'],['STRAIN',d.strain!=null?(+d.strain).toFixed(1):'--'],['WEEK KM',(d.weekKm||0).toFixed(1)]].filter(x=>x[0]==='WEEK KM'?d.weekKm!=null:x[0]==='STRAIN'&&(d.coros||d.garmin)&&d.strain==null?false:'recovery' in d);const sp=250,fz=88;
    const sm=[d.steps!=null?'STEPS '+d.steps.toLocaleString('en-US'):''].filter(Boolean);
    if(it.length){it.forEach((x,i)=>{const px=90+i*sp;t(px,y+40,x[0],'Space Mono',24,'#777','letter-spacing="4"');t(px,y+135,x[1],'Anton',fz,i===0?A:'#fff');});
    y+=200;}
    if(sm.length){t(90,y-14,sm.join('    '),'Space Mono',26,'#8a8782','letter-spacing="3"');y+=44;}
  }
  const bottom=2190;
  if(cfg.attempt>1){t(90,y+30,'ATTEMPT '+cfg.attempt,'Space Mono',26,A,'letter-spacing="5" font-weight="700"');y+=56;}
  // a provider refused the saved token: say so once, instead of quietly drawing 0 km or dashes
  if(d.reauth&&d.reauth.length){const N={strava:'STRAVA',whoop:'WHOOP',oura:'OURA',coros:'COROS',garmin:'GARMIN KEY',intervals:'INTERVALS.ICU'};t(90,y+30,'RECONNECT '+d.reauth.map(x=>N[x]||'').join(' & ')+' \u00b7 OPEN YOUR EDIT LINK','Space Mono',24,'#ff4326','letter-spacing="3"');y+=56;}
  const card=(label,big,sub,frac)=>{o.push(`<rect x="90" y="${y}" width="999" height="190" fill="#101010" stroke="#262626" stroke-width="2"/>`);
    t(130,y+56,label,'Space Mono',24,'#777','letter-spacing="5"');t(130,y+142,big,'Anton',84,'#fff');t(1049,y+142,sub,'Space Mono',30,A,'text-anchor="end" font-weight="700"');
    if(frac!=null)o.push(`<rect x="130" y="${y+164}" width="919" height="6" fill="#222"/><rect x="130" y="${y+164}" width="${919*Math.max(0,Math.min(1,frac))}" height="6" fill="${A}"/>`);y+=220;};
  const small=cfg.cards.filter(c=>c.t!=='list').length;
  let _lc=null,_ly=0;const _drop=[];const _chk=()=>{if(_lc&&y===_ly&&!(_lc.t==='stickers'&&!_lc.items.length))_drop.push((_lc.label||_lc.t)||'quote');};
  for(let c of cfg.cards){if(c.daily){const td=new Date(today).toISOString().slice(0,10);c={...c,items:c.items.map(i=>({...i,done:i.on===td}))};}_chk();_lc=c;_ly=y;
    if(c.t==='birthday'){const [m,dd]=c.date.split('-').map(Number);let nx=Date.UTC(n.getUTCFullYear(),m-1,dd);if(nx<today)nx=Date.UTC(n.getUTCFullYear()+1,m-1,dd);const k=Math.round((nx-today)/DAY);if(y+190<=bottom)card(c.label.toUpperCase(),k===0?'TODAY':k+' DAY'+(k===1?'':'S'),fmt(nx),null);}
    else if(c.t==='since'){if(c.date&&y+56<=2290){const k=Math.max(0,Math.round((today-utc(c.date))/DAY));t(90,y+40,c.label.toUpperCase()+'  \u00b7  DAY '+k,'Space Mono',28,'#8a8782','letter-spacing="4"');y+=56;}}
    else if(c.t==='quote'){const QS=['Small steps still count.','Show up, then see.','Slow is smooth, smooth is fast.','One good day at a time.','Rest is part of the plan.','Keep it simple, keep going.','Progress, not perfection.','Be kind to the body you have.','Do the next right thing.','Consistency beats intensity.','Today is enough.','Quiet effort adds up.','Start where you are.','Patience is also training.','Steady wins.','Breathe, then begin.','Make it easy to keep going.','You are building something.','Less noise, more habit.','Keep the streak, not the stress.','Finish the day well.','Every day is a vote for who you are.','Go gently, go daily.','Tiny habits, big change.','The work is the reward.','Stay with it.','Good things take time.','Come back to the basics.','Trust the process.','Be here, now.','Keep showing up.'];
      // tone set: a quote from the sourced list, new each day. Otherwise the old daily line.
      const pick=c.tone?pickQuote(c.tone,c.sport,new Date(today).toISOString().slice(0,10)+'|'+cfg.cards.indexOf(c)):null;
      if(pick){const ls=wrapQ('\u201c'+pick.text+'\u201d',46);const h=ls.length*58+54;if(y+h<=2330){ls.forEach((l,k)=>t(90,y+44+k*58,l,'Instrument Serif',46,'#9a9791','font-style="italic"'));t(90,y+44+ls.length*58-2,pick.who.toUpperCase(),'Space Mono',22,'#777','letter-spacing="4"');y+=h+20;}}
      else{const qt=c.text||GEN.line((cfg.goal.name||'')+'|'+new Date(today).toISOString().slice(0,10)+'|'+cfg.cards.indexOf(c),c.cat);const ls=wrapQ('\u201c'+qt+'\u201d',46);const h=ls.length*58+6;if(y+h<=2330){ls.forEach((l,k)=>t(90,y+44+k*58,l,'Instrument Serif',46,'#9a9791','font-style="italic"'));y+=h+10;}}}
    else if(c.t==='run'){const sp=c.sport||'run';const km=((sp==='run'?d.periodKm:d.by&&d.by[sp])||{})[c.period]||0;if(y+190<=bottom){card(c.label.toUpperCase()+' · '+c.period.toUpperCase(),`${km.toFixed(1)} / ${c.target} KM`,prog(km,c.target,c.show),km/c.target);
      // year pace (opt-in): where this year's km are heading at the current rate, and how far ahead of an even pace to the target
      if(c.pace&&c.period==='year'&&y+40<=bottom){const yr=n.getUTCFullYear(),y0=Date.UTC(yr,0,1),diy=(Date.UTC(yr+1,0,1)-y0)/DAY,doy=Math.round((today-y0)/DAY)+1,proj=Math.round(km/doy*diy),diff=Math.round(km-c.target*doy/diy);
        t(90,y+2,'ON PACE FOR '+proj.toLocaleString('en-US')+' KM  \u00b7  '+Math.abs(diff)+' KM '+(diff>=0?'AHEAD':'BEHIND'),'Space Mono',24,diff>=0?A:'#8a8782','letter-spacing="3"');y+=40;}}}
    else if(c.t==='edd'){
      // Eddington number (this year): the largest E with at least E days of E km or more
      if(y+190>bottom)continue;const sp=c.sport||'ride',y0=new Date(Date.UTC(n.getUTCFullYear(),0,1)).toISOString().slice(0,10);
      const km=Object.entries((d.dk&&d.dk[sp])||{}).filter(([k])=>k>=y0).map(([,v])=>v).sort((a,b)=>b-a);let E=0;while(E<km.length&&km[E]>=E+1)E++;
      const have=km.filter(v=>v>=E+1).length;card(((c.label||'EDDINGTON')+' · '+sp+' · THIS YEAR').toUpperCase(),'E = '+E,(E+1-have)+' MORE DAY'+(E+1-have===1?'':'S')+' OF '+(E+1)+'+ KM',have/(E+1));}
    else if(c.t==='year'){
      // year in dots: one dot per day this year, lit on days with any training; weeks run Monday to Sunday down each column
      const hh=232;if(y+hh>bottom)continue;const DS=new Set(d.days||[]),yr=n.getUTCFullYear(),y0=Date.UTC(yr,0,1),diy=(Date.UTC(yr+1,0,1)-y0)/DAY,off=(new Date(y0).getUTCDay()+6)%7,pit=919/53,sz=Math.round(pit*0.74);
      o.push(`<rect x="90" y="${y}" width="999" height="${hh}" fill="#101010" stroke="#262626" stroke-width="2"/>`);let tr=0;
      for(let i=0;i<diy;i++){const ms=y0+i*DAY,iso=new Date(ms).toISOString().slice(0,10),k=i+off,x=130+Math.floor(k/7)*pit,yy=y+86+(k%7)*pit;const on=DS.has(iso)&&ms<=today;if(on)tr++;
        o.push(`<rect x="${x.toFixed(1)}" y="${yy.toFixed(1)}" width="${sz}" height="${sz}" rx="${Math.round(sz/4)}" fill="${on?A:ms<=today?'#1f1f1f':'#151515'}"${ms===today?' stroke="#ffffff" stroke-width="2"':''}/>`);}
      t(130,y+56,((c.label||'THIS YEAR')+' · '+yr).toUpperCase(),'Space Mono',24,'#777','letter-spacing="5"');t(1049,y+56,tr+' DAY'+(tr===1?'':'S'),'Space Mono',28,A,'text-anchor="end" font-weight="700"');
      y+=hh+30;}
    else if(c.t==='race'){
      if(y+190>bottom)continue;const r=d.race;
      o.push(`<rect x="90" y="${y}" width="999" height="190" fill="#101010" stroke="#262626" stroke-width="2"/>`);
      t(130,y+56,c.label.toUpperCase(),'Space Mono',24,'#777','letter-spacing="5"');
      if(!r){t(130,y+135,'NO DATED RACE LISTED','Anton',56,'#fff');}
      else{const nm=r.name.length>34?r.name.slice(0,33)+'.':r.name;const k=Math.round((utc(r.date)-today)/DAY);
        t(130,y+130,nm.toUpperCase(),'Anton',nm.length>27?48:nm.length>20?58:68,'#fff');
        t(1049,y+56,(k===0?'TODAY':k+' DAY'+(k===1?'':'S')),'Space Mono',26,A,'text-anchor="end" font-weight="700"');
        t(130,y+170,fmt(utc(r.date))+' '+r.date.slice(0,4)+(r.dist.length?'  ·  '+r.dist.join(' '):''),'Space Mono',24,'#9a9791','letter-spacing="2"');}
      y+=220;}
    else if(c.t==='plan'){
      const base=c.base||(d.avg4||0);const P=target?plan({base,dist:c.dist,today,goal:target,start:c.start?utc(c.start):today}):null;const hh=300;
      if(y+hh>bottom)continue;
      o.push(`<rect x="90" y="${y}" width="999" height="${hh}" fill="#101010" stroke="#262626" stroke-width="2"/>`);
      t(130,y+56,c.label.toUpperCase(),'Space Mono',24,'#777','letter-spacing="5"');
      if(!P){t(130,y+160,base>0?'SET A FUTURE GOAL DATE':'ADD YOUR WEEKLY KM','Anton',60,'#fff');y+=hh+30;continue;}
      const pcc=c,ci=Math.max(0,Math.min(P.weeks.length-1,P.idx)),cur=P.weeks[ci],done=d.weekKm||0,rest=cur.kind==='easy';
      t(1049,y+56,'WEEK '+(ci+1)+' OF '+P.W+(rest?' · REST WEEK':cur.kind==='taper'?' · TAPER':''),'Space Mono',24,rest?'#ff4326':A,'text-anchor="end" font-weight="700"');
      t(130,y+142,done.toFixed(1)+' / '+cur.km+' KM','Anton',84,'#fff');t(1049,y+142,prog(done,cur.km,pcc&&pcc.show),'Space Mono',28,rest?'#ff4326':A,'text-anchor="end" font-weight="700"');
      o.push(`<rect x="130" y="${y+160}" width="919" height="6" fill="#222"/><rect x="130" y="${y+160}" width="${919*Math.min(1,done/cur.km)}" height="6" fill="${rest?'#ff4326':A}"/>`);
      if(pcc.today){const dl=7-(new Date(today).getUTCDay()+6)%7,rem=cur.km-done;t(130,y+196,rem<=0?'WEEK DONE':'TODAY ABOUT '+Math.max(0.5,Math.round(rem/dl*2)/2)+' KM','Space Mono',22,A,'letter-spacing="3" font-weight="700"');}
      // week bars
      const n2=P.weeks.length,bw=Math.min(52,(919-(n2-1)*6)/n2),mx2=Math.max(...P.weeks.map(w=>w.km));
      P.weeks.forEach((w,i)=>{const bh=Math.max(6,w.km/mx2*60),x=130+i*(bw+6),yb=y+266;
        const f=w.kind==='easy'?'none':w.kind==='taper'?'#3b4a33':A;const st=w.kind==='easy'?' stroke="#ff4326" stroke-width="2" stroke-dasharray="5 4"':i===ci?' stroke="#fff" stroke-width="2"':'';
        o.push(`<rect x="${x}" y="${yb-bh}" width="${bw}" height="${bh}" fill="${f}"${st}/>`);});
      t(1049,y+292,'PEAK '+P.peak+' KM'+(P.reachedPeak?'':' (RAMP-LIMITED)'),'Space Mono',20,'#777','text-anchor="end"');
      y+=hh+30;}
    else if(c.t==='diet'){
      // small understated sticker pills, not a card
      const pills=[];if(c.focus)pills.push({x:c.focus,i:1});c.targets.forEach(x=>pills.push({x:((x.v||'')+' '+(x.l||'')).trim(),i:0}));
      let px=90,py=y;if(py+58>bottom)continue;
      for(const pl of pills){const w2=Math.round(pl.x.length*(pl.i?15.5:15)+56);if(px+w2>1089){px=90;py+=76;if(py+58>bottom)break;}
        o.push(`<rect x="${px}" y="${py}" width="${w2}" height="58" rx="29" fill="${cfg.look==='ring'?'#1a0e16':AC?'#0c0c0c':'#0e140b'}" stroke="${A}" stroke-opacity=".55" stroke-width="2"/>`);
        t(px+28,py+39,pl.x,pl.i?'Instrument Serif':'Space Mono',pl.i?34:24,'#d9d6cf',pl.i?'font-style="italic"':'letter-spacing="1"');
        px+=w2+14;}
      y=py+58+30;}
    else if((c.t==='weather'||c.t==='sun')&&c.slim){const e=(d.env||{})[(+c.lat).toFixed(2)+','+(+c.lon).toFixed(2)]||{};
      const tx=c.t==='weather'?[e.temp!=null?e.temp+'\u00b0C':'',e.hi!=null?'H '+e.hi+' L '+e.lo:'',e.aqi!=null?'AQI '+e.aqi:''].filter(Boolean).join('   '):(()=>{const u=sunNext(e,now.getTime());if(!u.rise)return '';const r='SUNRISE '+f12(u.rise)+(u.rt?' TMRW':''),q='SUNSET '+f12(u.set)+(u.st?' TMRW':'');return u.sf?q+'   '+r:r+'   '+q})();
      if(tx&&y+44<=2300){t(90,y+30,tx,'Space Mono',26,'#8a8782','letter-spacing="3"');y+=44;}}
    else if(c.t==='weather'){
      if(y+210>bottom)continue;const e=(d.env||{})[(+c.lat).toFixed(2)+','+(+c.lon).toFixed(2)]||{};
      const WM=[[0,'CLEAR'],[1,'MOSTLY CLEAR'],[2,'PARTLY CLOUDY'],[3,'OVERCAST'],[45,'FOG'],[48,'FOG'],[51,'DRIZZLE'],[53,'DRIZZLE'],[55,'DRIZZLE'],[56,'DRIZZLE'],[57,'DRIZZLE'],[61,'RAIN'],[63,'RAIN'],[65,'HEAVY RAIN'],[66,'FREEZING RAIN'],[67,'FREEZING RAIN'],[71,'SNOW'],[73,'SNOW'],[75,'SNOW'],[77,'SNOW'],[80,'SHOWERS'],[81,'SHOWERS'],[82,'HEAVY SHOWERS'],[85,'SNOW SHOWERS'],[86,'SNOW SHOWERS'],[95,'THUNDERSTORM'],[96,'THUNDERSTORM'],[99,'THUNDERSTORM']];
      const cond=e.code==null?'':(WM.find(x=>x[0]===e.code)||[0,''])[1];
      o.push(`<rect x="90" y="${y}" width="999" height="210" fill="#101010" stroke="#262626" stroke-width="2"/>`);
      t(130,y+56,((c.label||c.place)+'').toUpperCase(),'Space Mono',24,'#777','letter-spacing="5"');
      t(1049,y+56,cond,'Space Mono',24,A,'text-anchor="end" font-weight="700"');
      t(130,y+142,e.temp==null?'--':e.temp+'°C','Anton',84,'#fff');
      if(e.hi!=null)t(1049,y+142,'H '+e.hi+'°  L '+e.lo+'°','Space Mono',30,'#d9d6cf','text-anchor="end"');
      if(e.aqi!=null){const cat=e.aqi<=50?'GOOD':e.aqi<=100?'MODERATE':e.aqi<=150?'UNHEALTHY FOR SENSITIVE':e.aqi<=200?'UNHEALTHY':e.aqi<=300?'VERY UNHEALTHY':'HAZARDOUS';
        t(130,y+182,'AQI '+e.aqi+' · '+cat,'Space Mono',22,e.aqi>150?'#ff4326':'#9a9791','letter-spacing="2"');}
      t(1049,y+182,'OPEN-METEO','Space Mono',16,'#444','text-anchor="end" letter-spacing="3"');
      y+=240;}
    else if(c.t==='sun'){
      if(y+150>bottom)continue;const e=(d.env||{})[(+c.lat).toFixed(2)+','+(+c.lon).toFixed(2)]||{};
      o.push(`<rect x="90" y="${y}" width="999" height="150" fill="#101010" stroke="#262626" stroke-width="2"/>`);
      const u=sunNext(e,now.getTime());const ev=[['SUNRISE'+u.rt,f12(u.rise)],['SUNSET'+u.st,f12(u.set)]];if(u.sf)ev.reverse();// whichever comes next is shown first
      t(130,y+48,ev[0][0],'Space Mono',22,'#777','letter-spacing="5"');t(130,y+120,ev[0][1],'Anton',64,'#fff');
      t(1049,y+48,ev[1][0],'Space Mono',22,'#777','text-anchor="end" letter-spacing="5"');t(1049,y+120,ev[1][1],'Anton',64,'#fff','text-anchor="end"');
      if(u.rise&&u.set&&u.same){const m=mins(u.set)-mins(u.rise);t(590,y+120,Math.floor(m/60)+'H '+String(m%60).padStart(2,'0')+'M','Space Mono',28,A,'text-anchor="middle" font-weight="700"');}
      t(590,y+48,((c.label||c.place)+'').toUpperCase(),'Space Mono',18,'#555','text-anchor="middle" letter-spacing="4"');
      y+=180;}
    else if(c.t==='sleep'){
      if(y+190>bottom)continue;const z=d.oura;
      o.push(`<rect x="90" y="${y}" width="999" height="190" fill="#101010" stroke="#262626" stroke-width="2"/>`);
      t(130,y+56,((c.label||'SLEEP · OURA')+'').toUpperCase(),'Space Mono',24,'#777','letter-spacing="5"');
      if(!z){t(130,y+135,'CONNECT OURA','Anton',56,'#fff');}
      else{const hh=z.secs!=null?Math.floor(z.secs/3600)+'H '+String(Math.round(z.secs%3600/60)).padStart(2,'0')+'M':'--';t(130,y+142,hh,'Anton',84,'#fff');
        if(z.score!=null){t(1049,y+142,'SCORE '+z.score,'Space Mono',30,A,'text-anchor="end" font-weight="700"');o.push(`<rect x="130" y="${y+164}" width="919" height="6" fill="#222"/><rect x="130" y="${y+164}" width="${919*Math.min(1,z.score/100)}" height="6" fill="${A}"/>`);}}
      y+=220;}
    else if(c.t==='stats'){
      const hh=340;if(y+hh>bottom)continue;
      const SPS=c.sport&&c.sport!=='all'?[c.sport]:['run','ride','swim'];
      const g=sp=>(d.by&&d.by[sp])||(sp==='run'?{week:d.weekKm||0,month:(d.periodKm||{}).month||0,avg4:d.avg4||0,lastWeek:0,lastMonth:0,h:[]}:{});
      const sum=f=>SPS.reduce((s,sp)=>s+(+f(g(sp))||0),0);
      const hist=[];for(let k=7;k>=0;k--)hist.push(sum(x=>(x.h||[])[k]));// oldest to newest, last item is this week
      const V=c.view||'lastweek',nameOf={week:'THIS WEEK',lastweek:'LAST WEEK',month:'THIS MONTH',lastmonth:'LAST MONTH',next:'NEXT WEEK'};
      let big,sub='',unit='KM',hi=-1;
      if(V==='next'){const pc=cfg.cards.find(x=>x.t==='plan');let nx=0,kind='';
        if(pc&&target){const P=plan({base:pc.base||(d.avg4||0),dist:pc.dist,today,goal:target,start:pc.start?utc(pc.start):today});if(P){const i=Math.min(P.weeks.length-1,Math.max(0,P.idx)+1),w=P.weeks[i];nx=w.km;kind=w.kind==='easy'?'REST WEEK':w.kind==='taper'?'TAPER WEEK':'PLAN';}}
        if(!nx){const mc=cfg.cards.find(x=>x.t==='mileage'&&(x.week>0));const av=sum(x=>x.avg4);nx=mc?mc.week:Math.round(av*1.1*10)/10;kind=mc?'WEEKLY GOAL':'AVG +10%';}
        big=nx;sub=kind;}
      else{const key={week:'week',lastweek:'lastWeek',month:'month',lastmonth:'lastMonth'}[V]||'lastWeek';big=sum(x=>x[key]);
        if(V==='week'){const av=sum(x=>x.avg4);if(av>0)sub='AVG '+av.toFixed(1);hi=7;}
        else if(V==='lastweek'){const pv=hist[5],df=big-pv;if(pv>0||big>0)sub=(df>=0?'+':'')+df.toFixed(1)+' VS WEEK BEFORE';hi=6;}
        else{const day=V==='month'?Math.max(1,new Date(today).getUTCDate()):new Date(Date.UTC(new Date(today).getUTCFullYear(),new Date(today).getUTCMonth(),0)).getUTCDate();sub=(big/day).toFixed(1)+' PER DAY';}}
      o.push(`<rect x="90" y="${y}" width="999" height="${hh}" fill="#101010" stroke="#262626" stroke-width="2"/>`);
      t(130,y+56,(c.label||nameOf[V]).toUpperCase(),'Space Mono',24,'#777','letter-spacing="5"');
      t(130,y+148,big.toFixed(1),'Anton',92,'#fff');t(130+String(big.toFixed(1)).length*38+22,y+148,unit,'Space Mono',30,A,'font-weight="700"');
      if(sub)t(1049,y+148,sub,'Space Mono',26,A,'text-anchor="end" font-weight="700"');
      const parts=SPS.map(sp=>[sp,V==='next'?0:+(g(sp)[{week:'week',lastweek:'lastWeek',month:'month',lastmonth:'lastMonth'}[V]]||0)]).filter(x=>x[1]>0&&SPS.length>1).map(x=>x[0].toUpperCase()+' '+x[1].toFixed(1));
      if(parts.length)t(130,y+192,parts.join('     '),'Space Mono',24,'#9a9791','letter-spacing="3"');
      // progress over time: weekly km for the last 8 weeks, plus a dashed bar for next week
      const bars=hist.slice();if(V==='next')bars.push(big);const nb=bars.length,bw=Math.min(90,Math.floor((919-(nb-1)*10)/nb)),mx=Math.max(1,...bars),yb=y+300,mh=62,lw=nb*bw+(nb-1)*10,bx=130+Math.round((919-lw)/2);
      bars.forEach((v,i)=>{const bh=Math.max(4,v/mx*mh),x=bx+i*(bw+10),isN=V==='next'&&i===nb-1,cur=isN||i===hi||(V==='next'&&i===nb-2&&false);
        o.push(`<rect x="${x}" y="${yb-bh}" width="${bw}" height="${bh}" fill="${isN?'none':cur?A:'#3a3a3a'}"${isN?` stroke="${A}" stroke-width="2" stroke-dasharray="5 4"`:''}/>`);});
      t(130,y+326,'LAST 8 WEEKS'+(V==='next'?' AND NEXT WEEK':''),'Space Mono',18,'#555','letter-spacing="4"');
      y+=hh+30;}
    else if(c.t==='mileage'){
      if(y+190>bottom)continue;
      const sp=c.sport||'run',ds=sp==='run'?{...(d.periodKm||{}),week:d.weekKm,avg4:d.avg4}:(d.by&&d.by[sp])||{};const wk=ds.week||0,mk=ds.month||0,mt=c.month,pre=sp==='run'?'':sp.toUpperCase()+' ';
      const pc=cfg.cards.find(x=>x.t==='plan');let wt=c.week;
      if(sp==='run'&&!wt&&pc&&target){const P=plan({base:pc.base||(d.avg4||0),dist:pc.dist,today,goal:target,start:pc.start?utc(pc.start):today});if(P)wt=P.weeks[Math.max(0,Math.min(P.weeks.length-1,P.idx))].km;}
      if(!wt&&ds.avg4)wt=Math.round(ds.avg4*1.1);
      o.push(`<rect x="90" y="${y}" width="999" height="190" fill="#101010" stroke="#262626" stroke-width="2"/>`);
      const col=(x,lab,v,tg,sub)=>{t(x,y+52,lab,'Space Mono',22,'#777','letter-spacing="5"');
        t(x,y+128,v.toFixed(1),'Anton',72,'#fff');const vw=String(v.toFixed(1)).length*34+14;t(x+vw,y+128,tg?'/ '+tg+' KM':'KM','Space Mono',28,A,'font-weight="700"');
        o.push(`<rect x="${x}" y="${y+152}" width="420" height="6" fill="#222"/>`);if(tg){o.push(`<rect x="${x}" y="${y+152}" width="${420*Math.min(1,v/tg)}" height="6" fill="${A}"/>`);t(x+420,y+52,prog(v,tg,c.show),'Space Mono',22,A,'text-anchor="end" font-weight="700"');}};
      col(130,pre+'THIS WEEK',wk,wt,'');
      col(610,pre+'THIS MONTH',mk,mt,'');
      y+=220;}
    else if(c.t==='stickers'){
      if(!c.items.length)continue;let px=90,py=y;const bot2=2330;if(py+(c.label?40:0)+58>bot2)continue;if(c.label){t(90,py+20,c.label.toUpperCase(),'Space Mono',22,'#777','letter-spacing="5"');py+=40;}
      for(const it of c.items){const w2=Math.round(it.length*15+56);if(px+w2>1089){px=90;py+=76;if(py+58>bot2){_drop.push((c.label||'rules')+' (some items)');break;}}
        o.push(`<rect x="${px}" y="${py}" width="${w2}" height="58" rx="29" fill="${cfg.look==='ring'?'#1a0e16':AC?'#0c0c0c':'#0e140b'}" stroke="${A}" stroke-opacity=".55" stroke-width="2"/>`);
        t(px+28,py+39,it,'Space Mono',24,'#d9d6cf','letter-spacing="1"');px+=w2+14;}
      y=py+58+30;}
    else if(c.t==='list'){
      const rows=Math.min(c.items.length,Math.floor((bottom-y-110)/62));if(rows<1)continue;const hgt=110+rows*62;
      o.push(`<rect x="90" y="${y}" width="999" height="${hgt}" fill="#101010" stroke="#262626" stroke-width="2"/>`);
      const dn=c.items.filter(i=>i.done).length;t(130,y+56,c.label.toUpperCase(),'Space Mono',24,'#777','letter-spacing="5"');t(1049,y+56,dn+'/'+c.items.length+' DONE'+(rows<c.items.length?' · +'+(c.items.length-rows)+' MORE':''),'Space Mono',24,A,'text-anchor="end" font-weight="700"');
      c.items.slice(0,rows).forEach((i,k)=>{const yy=y+120+k*62;
        o.push(`<rect x="130" y="${yy-28}" width="34" height="34" fill="${i.done?A:'none'}" stroke="${i.done?A:'#555'}" stroke-width="3"/>`);
        t(190,yy,i.text,'Space Mono',32,i.done?'#666':'#fff',i.done?'text-decoration="line-through"':'');
        if(i.due)t(1049,yy,fmt(utc(i.due))+' '+i.due.slice(2,4),'Space Mono',26,i.done?'#555':'#9a9791','text-anchor="end"');});
      y+=hgt+30;}
  }
  // optional filler for leftover space (his choice, off by default): a small line or a thin progress bar
  if(cfg.filler==='bar'&&total>0&&y+110<=bottom){const fr=Math.max(0,Math.min(1,done/total));
    t(90,y+30,'DAY '+Math.min(done,total)+' OF '+total,'Space Mono',24,'#777','letter-spacing="5"');t(1089,y+30,Math.round(fr*100)+'%','Space Mono',24,A,'text-anchor="end" letter-spacing="3"');
    o.push(`<rect x="90" y="${y+50}" width="999" height="8" fill="#222"/><rect x="90" y="${y+50}" width="${Math.round(999*fr)}" height="8" fill="${A}"/>`);y+=100;}
  else if(cfg.filler==='quote'){const qt=GEN.line((cfg.goal.name||'')+'|'+new Date(today).toISOString().slice(0,10)+'|filler');const ls=wrapQ('\u201c'+qt+'\u201d',46);const h=ls.length*58+6;if(y+h<=2330){ls.forEach((l,k)=>t(90,y+44+k*58,l,'Instrument Serif',46,'#9a9791','font-style="italic"'));y+=h+10;}}
  _chk();module.exports.lastDropped=_drop;
  // light looks: swap the dark card colours and fonts drawn after the header for the look's own
  // rounding (and see-through cards) is decided on the dark card colour, so it runs before that colour is swapped
  const TH=THEME[cfg.look];if(TH)for(let i=hEnd;i<o.length;i++){if(TH.rx&&!/ rx="/.test(o[i])&&/^<rect [^>]*fill="#101010" stroke=/.test(o[i]))o[i]=o[i].replace('<rect ',`<rect rx="${TH.rx}" `+(TH.glass?'fill-opacity="0.45" stroke-opacity="0.18" ':''));
    o[i]=o[i].replace(/(fill|stroke)="(#[0-9a-f]{3,6})"/g,(m,a,c)=>`${a}="${TH.sw[c]||c}"`).replace(/font-family="([^"]+)"/g,(m,f)=>`font-family="${TH.font[f]||f}"`);}
  if(guide){const z=(y1,y2,l)=>{o.push(`<rect x="0" y="${y1}" width="1179" height="${y2-y1}" fill="#ff4326" fill-opacity="0.13" stroke="#ff4326" stroke-opacity=".5" stroke-dasharray="14 10" stroke-width="3"/><text x="40" y="${y1+44}" font-family="Space Mono" font-size="30" fill="#ff4326">${l}</text>`)};
    z(0,600,'CLOCK, DATE, STATUS BAR');z(600,800,'WIDGET ROW');z(2200,2556,'FLASHLIGHT, CAMERA, HOME BAR');}
  o.push('</svg>');return restyle(o.join(''));
}
// Inter everywhere: the old display, mono and serif faces map to Inter weights (headings 800, text 400, italic subtitle 300)
function restyle(x){
  const adv=c=>c===' '?.18:/[0-9]/.test(c)?.6:/[A-Z]/.test(c)?.688:/[a-z]/.test(c)?.569:/[.,:;'|!]/.test(c)?.3:.62;
  // data-keep: text drawn in its own face on purpose (the Quiet look's serif); left as written
  return x.replace(/<text ([^>]*)>([^<]*)<\/text>/g,(m,a,txt)=>{const fam=(/font-family="([^"]+)"/.exec(a)||[])[1];if(!fam||/ data-keep/.test(a))return m;
  let w=/font-weight="(\d+)"/.exec(a);w=w?+w[1]:0;a=a.replace(/ ?font-weight="\d+"/,'').replace(/ ?font-style="[a-z]+"/,'').replace(/font-family="[^"]+"/,'font-family="Inter"');
  const W={'Anton':800,'Fraunces':800,'Instrument Serif':300}[fam]||(w>=700?700:400);
  let z=+/font-size="([\d.]+)"/.exec(a)[1];if(fam==='Anton')z=Math.round(z*0.8);
  const xx=+(/ x="(-?[\d.]+)"/.exec(a)||[0,0])[1],ls=+(/letter-spacing="([\d.]+)"/.exec(a)||[0,0])[1],an=(/text-anchor="(\w+)"/.exec(a)||[0,'start'])[1];
  const s=txt.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&quot;/g,'"');let wd=0;for(const c of s)wd+=adv(c);
  const room=an==='middle'?999:an==='end'?xx-90:1089-xx;const full=wd*z+ls*s.length;if(full>room&&room>0)z=Math.floor(z*room/full);
  a=a.replace(/font-size="[\d.]+"/,`font-size="${z}"`);return `<text ${a} font-weight="${W}">${txt}</text>`;});}
const png=(cfg,d,now,guide)=>new Resvg(svg(cfg,d,now,guide),{font:{fontFiles:['quiet','line','editorial'].includes(cfg.look)?fontFilesSerif:THEME[cfg.look]?fontFilesLight:fontFiles,loadSystemFonts:false,defaultFontFamily:'Inter'}}).render().asPng();
// Weekly recap: a square-ish share picture of this week (Monday to Sunday, IST): days trained, km per sport, streak
function recapSvg(cfg,d,now=new Date()){d=d||{};const A=(cfg.accent&&ACCENTS[cfg.accent])||ACC[cfg.look]||'#9dc783',n=new Date(now.getTime()+19800000),T=Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate()),DAY=864e5,mon=T-((n.getUTCDay()+6)%7)*DAY;
  const DS=new Set(d.days||[]),iso=t=>new Date(t).toISOString().slice(0,10),f=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}),o=[];
  const tx=(x,y,s,z,c,w,ex='')=>o.push(`<text x="${x}" y="${y}" font-family="Inter" font-size="${z}" fill="${c}" font-weight="${w}" ${ex}>${esc(s)}</text>`);
  let tr=0;for(let i=0;i<7;i++){const t=mon+i*DAY,on=t<=T&&DS.has(iso(t));if(on)tr++;const x=90+i*132;
    o.push(`<rect x="${x}" y="560" width="108" height="108" rx="20" fill="${on?A:t<=T?'#1f1f1f':'#141414'}"${t===T?' stroke="#fff" stroke-width="3"':''}/>`);tx(x+54,712,'MTWTFSS'[i],24,'#777',400,'text-anchor="middle"');}
  // streak counts back from today, or from yesterday while today is not done yet
  let run=0;for(let t=DS.has(iso(T))?T:T-DAY;DS.has(iso(t));t-=DAY)run++;
  const by=d.by||{},km=[['RUN',(by.run&&by.run.week)||(d.periodKm&&d.periodKm.week)||0],['RIDE',(by.ride&&by.ride.week)||0],['SWIM',(by.swim&&by.swim.week)||0]].filter(x=>x[1]>0);
  tx(90,140,'WEEK OF '+f(mon).toUpperCase()+' \u2013 '+f(mon+6*DAY).toUpperCase(),26,'#777',400,'letter-spacing="5"');
  tx(90,260,(cfg.goal&&cfg.goal.name||'My week').toUpperCase().slice(0,24),76,'#fff',800);
  tx(90,470,String(tr),190,A,800);tx(90+(tr>9?240:130),470,'OF 7 DAYS',44,'#d9d6cf',400);
  km.forEach((x,i)=>{const X=90+i*330;tx(X,800,x[0],24,'#777',400,'letter-spacing="5"');tx(X,880,(+x[1]).toFixed(1),64,'#fff',800);});
  tx(90,1000,'STREAK '+run+' DAY'+(run===1?'':'S')+(cfg.attempt>1?'  \u00b7  ATTEMPT '+cfg.attempt:''),30,A,700,'letter-spacing="4"');
  tx(90,1260,'STREAKWALL',24,'#555',400,'letter-spacing="8"');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><rect width="1080" height="1350" fill="#0a0a0a"/>${o.join('')}</svg>`;}
const recapPng=(cfg,d,now)=>new Resvg(recapSvg(cfg,d,now),{font:{fontFiles,loadSystemFonts:false,defaultFontFamily:'Inter'}}).render().asPng();
module.exports={svg,png,recapSvg,recapPng};
