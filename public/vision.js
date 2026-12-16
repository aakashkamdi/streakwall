(function(){
var PACK={
 'Career':['Ship the work I am proud of','Ask for the raise','Say no to the wrong meetings','Become the person people call first','Build something of my own','Finish the hard project first','Learn one skill that scares me','Leave on time, every day'],
 'Health':['Sleep eight hours, no excuses','Move my body every day','Cook at home most nights','Strong, not just thin','Drink water before coffee','Keep every check-up booked','Walk after dinner','Rest is part of training'],
 'Money':['Pay off the last card','Save before I spend','Build a six month cushion','Invest a little every month','Know my numbers by heart','Buy fewer, better things','Open the account, start today','Spend on what I value'],
 'Home':['A calm, tidy kitchen','One plant in every room','Slow mornings by the window','Paint the wall I keep avoiding','Dinner at the table with people','A reading corner that is mine','Fix what is broken','Make it feel like me'],
 'Travel':['Book the trip I keep postponing','One new country this year','A weekend with no plans','Pack light, stay curious','Watch a sunrise somewhere new','Learn how to order in the local language','Take the long way there','Go alone at least once'],
 'Creative':['Make something every week','Finish the draft','Show my work before it is ready','Pick up the instrument again','Fifteen minutes of drawing a day','Write the first page today','Start before I feel ready','Make it badly, then make it better'],
 'Relationships':['Call the friends I miss','Be present, phone down','Say thank you out loud','Plan the monthly dinner','Forgive and move on','Show up when it is inconvenient','Be the friend I want to have','Spend real time with family'],
 'Learning':['Read twenty pages a day','Finish one course this quarter','Learn to code a little','Take notes, then use them','Study the thing I avoid','One book a month','Teach what I learn','Stay a beginner'],
 'Calm':['Ten quiet minutes each morning','Less scrolling, more living','Breathe before I reply','Protect one slow evening a week','Let the small things go','Be kind to myself today','Do one thing at a time','Enough is enough'],
 'Fitness':['Run the race I signed up for','Hit the gym three times a week','Lift heavier than last month','Stretch every night','Run a faster 5K','Never skip two days in a row','Train for the long game','Show up on the bad days too']};
var TONES=['t3','t1','t2','t1','t4','t1'];var ORDER=['t1','t2','t3','t4'];
// Three minimal directions. Flat fills, one soft accent, 4 tones each, a display face for title and quote, Inter for tiles.
var PAL={
 mono:{bg:'#0a0a0a',t1:['#121212','#f1efeb','#262626'],t2:['#1a1a1a','#f1efeb','#2e2e2e'],t3:['#9dc783','#0a0a0a','#9dc783'],t4:['#ebe8e1','#0a0a0a','#ebe8e1'],mute:'#8f8b84',hf:'"Instrument Serif"',hw:400,hs:1.18,qf:'"Instrument Serif"',qs:'italic',tf:'Inter',tw:600},
 earth:{bg:'#13100e',t1:['#201a16','#e8dfd2','#2f2720'],t2:['#2c241d','#e8dfd2','#3a3027'],t3:['#b8a283','#17120e','#b8a283'],t4:['#8b9a7c','#12160e','#8b9a7c'],mute:'#8f8576',hf:'Fraunces',hw:500,hs:1,qf:'Fraunces',qs:'normal',tf:'Fraunces',tw:500},
 mist:{bg:'#0b0d10',t1:['#13171c','#dfe6ee','#202730'],t2:['#1b222a','#dfe6ee','#29323d'],t3:['#a9bccf','#0b0d10','#a9bccf'],t4:['#dde3ea','#0b0d10','#dde3ea'],mute:'#7f8a96',hf:'Newsreader',hw:400,hs:1.08,qf:'Newsreader',qs:'normal',tf:'Inter',tw:600},
 blue:{bg:'#070b14',t1:['#0d1424','#dce8ff','#1a2745'],t2:['#121b33','#dce8ff','#22335c'],t3:['#5b9dff','#06101f','#5b9dff'],t4:['#a9c8ff','#06101f','#a9c8ff'],mute:'#7185a8',hf:'Newsreader',hw:400,hs:1.08,qf:'Newsreader',qs:'normal',tf:'Inter',tw:600}};
var OLD={green:'t3',violet:'t2',amber:'t4',blue:'t2',pink:'t4',red:'t3',light:'t4',dark:'t1'};
// Visionary line of the day, same recipe as the card quotes: an opener, a middle line and a closer in a seeded order. Original text.
var QA=['See it clearly first.','Build the picture before the plan.','Aim past what is comfortable.','Dream in detail.','Start from the ending you want.','Think a year ahead, act today.','Hold the long view.','Imagine it finished.','Draw the line further out.','Make the vision specific.','Look past this week.','Name what you are building.'];
var QB=['Then walk toward it.','The days will follow.','Let it pull you forward.','Everything else gets simpler.','Return to it daily.','It starts to feel inevitable.','Then earn it, one day at a time.','The picture does the work.','Keep it where you can see it.','Direction beats speed.','Small steps will get you there.','You will recognise it when you arrive.'];
var QC=['What you picture, you can plan.','A clear future makes the present easier.','Ambition needs a place to live.','The future belongs to the patient builder.','Vision without a first step is a wish.','Big things start as quiet decisions.','Your horizon is yours to move.','Progress is the vision, made small.','The work gets lighter when the why is clear.','Decide who you are becoming.','Every great thing was once only an idea.','Build toward the life you can already see.','A bright horizon makes a steady walker.','Courage is picturing more.','Make room for the version of you that is coming.','Trust the long road.','Clarity is a kind of momentum.','Today is part of the picture.'];
function quote(){var h=dseed(dayKey()+'q'),r=function(){h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296},p=function(l){return l[Math.floor(r()*l.length)]};
 var a=p(QA),b=p(QB),c=p(QC),o=['acb','cab','abc'][Math.floor(r()*3)],m={a:a,b:b,c:c};return o.split('').map(function(k){return m[k]}).join(' ')}
var LAY=['Mosaic','Grid','Stack'];
var HZ=[['month','Month'],['quarter','Quarter'],['half','6 months'],['year','Year']];
var MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
var KEY='sw-vision-v1',MAX=6,S;
function now(){return new Date(Date.now()+330*60000)}
function dayKey(){return now().toISOString().slice(0,10)}
// period of the current horizon: default title and days left (calendar periods, IST)
function period(h){var n=now(),y=n.getUTCFullYear(),m=n.getUTCMonth(),a,b,t;
 if(h==='month'){a=m;b=m+1;t=MN[m]+' '+y}
 else if(h==='quarter'){a=m-m%3;b=a+3;t='Q'+(a/3+1)+' '+y}
 else if(h==='half'){a=m<6?0:6;b=a+6;t=(m<6?'H1 ':'H2 ')+y}
 else{a=0;b=12;t=String(y)}
 var end=Date.UTC(y,b,1),tod=Date.UTC(y,m,n.getUTCDate()),left=Math.round((end-tod)/864e5);
 return{title:t,left:left}}
function load(){try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
 if(!S||typeof S!=='object')S={};
 if(!S.boards){S.boards={};if(S.tiles)S.boards.year={title:S.title||'',tiles:S.tiles};delete S.tiles;delete S.title}
 HZ.forEach(function(h){var b=S.boards[h[0]];if(!b)b=S.boards[h[0]]={title:'',tiles:[]};b.tiles=(b.tiles||[]).slice(0,MAX);b.tiles.forEach(function(t){if(OLD[t.tone])t.tone=OLD[t.tone]})});
 if(!S.palette||!PAL[S.palette])S.palette='blue';if(!S.horizon)S.horizon='year';if(!S.layout)S.layout='Mosaic';if(S.daily===undefined)S.daily=true}
function B(){return S.boards[S.horizon]}
function title(){return B().title||period(S.horizon).title}
function dseed(k){var h=0;for(var i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i))>>>0;return h}
function daily(){var b=B();if(!S.daily||b.tiles.length>=MAX)return null;var h=dseed(dayKey()+S.horizon),th=Object.keys(PACK),t=th[h%th.length],l=PACK[t];var lt=b.tiles.length?b.tiles[b.tiles.length-1].tone:'',tn=['t1','t2','t4'].filter(function(q){return q!==lt});return{text:l[(h>>>4)%l.length],tone:tn[(h>>>8)%tn.length],daily:1}}
function all(){var d=daily();return d?B().tiles.concat([d]):B().tiles}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
var $=function(i){return document.getElementById(i)};
function spanRects(T,W,H,g,lay){
 if(!T.some(function(t){return t.size}))return rects(T.length,W,H,g,lay);
 var SP={big:[2,2],wide:[2,1],tall:[1,2],small:[1,1]},grid=[],pos=[];
 function free(r,c,w,h){for(var y=r;y<r+h;y++)for(var x=c;x<c+w;x++)if(grid[y]&&grid[y][x]!=null)return false;return true}
 function put(r,c,w,h,i){for(var y=r;y<r+h;y++){grid[y]=grid[y]||[null,null];for(var x=c;x<c+w;x++)grid[y][x]=i}}
 T.forEach(function(t,i){var s=SP[t.size]||[1,1],w=s[0],h=s[1],r=0,done=false;while(!done){for(var c=0;c+w<=2&&!done;c++)if(free(r,c,w,h)){put(r,c,w,h,i);pos[i]={r:r,c:c,w:w,h:h};done=true}r++}});
 var rows=grid.length;for(var y=0;y<rows;y++)grid[y]=grid[y]||[null,null];
 var ch=true,guard=0;while(ch&&guard++<20){ch=false;pos.forEach(function(p,i){
  if(p.w===1){var c2=p.c===0?1:0,ok=true;for(var y=p.r;y<p.r+p.h;y++)if(grid[y][c2]!=null)ok=false;if(ok){for(var y=p.r;y<p.r+p.h;y++)grid[y][c2]=i;p.c=0;p.w=2;ch=true}}
  if(p.r+p.h<rows){var ok2=true;for(var x=p.c;x<p.c+p.w;x++)if(grid[p.r+p.h][x]!=null)ok2=false;if(ok2){for(var x=p.c;x<p.c+p.w;x++)grid[p.r+p.h][x]=i;p.h++;ch=true}}})}
 var rh=(H-g*(rows-1))/rows,cw=(W-g)/2;
 return pos.map(function(p){return[p.c*(cw+g),p.r*(rh+g),p.w*cw+(p.w-1)*g,p.h*rh+(p.h-1)*g]})}
function rects(n,W,H,g,lay){
 var r=[],i,c,rw,rh;
 if(n<=0)return r;
 if(n===1)return[[0,0,W,H]];
 if(lay==='Stack'){rh=(H-g*(n-1))/n;for(i=0;i<n;i++)r.push([0,i*(rh+g),W,rh]);return r}
 if(lay==='Grid'){c=n<=2?1:2;var rows=Math.ceil(n/c);rh=(H-g*(rows-1))/rows;rw=(W-g*(c-1))/c;
  for(i=0;i<n;i++){var cc=i%c,rr=Math.floor(i/c);var last=(i===n-1&&n%c===1);r.push([last?0:cc*(rw+g),rr*(rh+g),last?W:rw,rh])}return r}
 if(n===2){rh=(H-g)/2;return[[0,0,W,rh],[0,rh+g,W,rh]]}
 var lw=(W-g)*0.56,rw2=W-g-lw,k=n-1;if(n>=5)k=n-3;
 var bandN=n-1-k,bandH=bandN?(H-g)*0.28:0,mh=H-bandH-(bandN?g:0);
 r.push([0,0,lw,mh]);rh=(mh-g*(k-1))/k;
 for(i=0;i<k;i++)r.push([lw+g,i*(rh+g),rw2,rh]);
 if(bandN){var bw=(W-g*(bandN-1))/bandN;for(i=0;i<bandN;i++)r.push([i*(bw+g),mh+g,bw,bandH])}
 return r}
function wrap(x,t,w){var ws=t.split(/\s+/),out=[],cur='';ws.forEach(function(a){var q=cur?cur+' '+a:a;if(cur&&x.measureText(q).width>w){out.push(cur);cur=a}else cur=q});if(cur)out.push(cur);return out}
function ls(x,v){if(x.letterSpacing!==undefined)x.letterSpacing=v+'px'}
function tile(x,r,t,u){
 var p=PAL[S.palette],c=p[t.tone]||p.t1,rx=r[0],ry=r[1],rw=r[2],rh=r[3],rad=u*10;
 x.fillStyle=c[0];x.strokeStyle=c[2];x.lineWidth=Math.max(1,u*1.5);
 x.beginPath();if(x.roundRect)x.roundRect(rx,ry,rw,rh,rad);else x.rect(rx,ry,rw,rh);x.fill();x.stroke();
 var mn=Math.min(rw,rh),pad=mn*0.15,w=rw-pad*2,h=rh-pad*2,fs=Math.min(rh*0.34,rw*0.17),lines,lh;
 x.fillStyle=c[1];x.textBaseline='alphabetic';
 for(;fs>8;fs-=2){x.font=p.tw+' '+fs+'px '+p.tf+',Inter,sans-serif';lines=wrap(x,t.text||'',w);lh=fs*1.18;
  if(lines.length*lh<=h&&lines.every(function(l){return x.measureText(l).width<=w}))break}
 var y=ry+rh-pad-(lines.length-1)*lh-fs*0.2;
 lines.forEach(function(l,i){x.fillText(l,rx+pad,y+i*lh)});
 if(t.daily){x.font='700 '+Math.max(10,15*u)+'px Inter,sans-serif';ls(x,3*u);x.fillStyle=c[1];x.globalAlpha=.55;x.fillText('TODAY',rx+pad,ry+pad+12*u);x.globalAlpha=1;ls(x,0)}}
function qlines(x,q,w){return wrap(x,q,w)}
function draw(cv,W,H,mode){
 cv.width=W;cv.height=H;var x=cv.getContext('2d'),u=W/1080,P=period(S.horizon),PL=PAL[S.palette],k=W/1179;
 var left=P.left+' day'+(P.left===1?'':'s')+' left',q=quote();
 x.fillStyle=PL.bg;x.fillRect(0,0,W,H);
 var m=W*0.08,top,bot,hy,hs=PL.hs;
 var HF=function(sz){x.font=PL.hw+' '+Math.round(sz*hs)+'px '+PL.hf+',Inter,sans-serif'};
 var QF=function(sz){x.font=PL.qs+' '+(PL.qf==='Fraunces'?500:400)+' '+Math.round(sz)+'px '+PL.qf+',Inter,sans-serif'};
 if(mode==='wall'){top=H*930/2556;bot=H*386/2556;
  x.fillStyle='#f1efeb';HF(60*k);x.fillText(title().slice(0,28),m,H*858/2556);
  x.fillStyle=PL.t3[0];x.fillRect(m,H*884/2556,64*k,6*k);
  x.fillStyle=PL.mute;x.font='500 '+Math.round(28*k)+'px Inter,sans-serif';x.textAlign='right';x.fillText(left,W-m,H*858/2556);x.textAlign='left';
  QF(40*k);x.fillStyle='#cfccc5';var ql=qlines(x,q,W-m*2);ql.slice(0,3).forEach(function(l,i){x.fillText(l,m,H*2170/2556+86*k+i*52*k)})}
 else{top=m+u*130;bot=m+u*190;
  x.fillStyle=PL.mute;x.font='600 '+22*u+'px Inter,sans-serif';ls(x,5*u);x.fillText('VISION BOARD',m,m+22*u);ls(x,0);
  x.textAlign='right';x.font='500 '+24*u+'px Inter,sans-serif';x.fillText(left,W-m,m+22*u);x.textAlign='left';
  x.fillStyle='#f1efeb';HF(68*u);x.fillText(title().slice(0,28),m,m+100*u);
  QF(32*u);x.fillStyle='#cfccc5';var ql=qlines(x,q,W-m*2).slice(0,2);ql.forEach(function(l,i){x.fillText(l,m,H-m-50*u-(ql.length-1-i)*44*u)});
  x.fillStyle=PL.mute;x.font='400 '+20*u+'px Inter,sans-serif';x.textAlign='right';x.fillText('streakwall.vercel.app',W-m,H-m*0.55);x.textAlign='left'}
 var T=all(),g=20*u,rs=spanRects(T,W-m*2,H-top-bot,g,S.layout);
 rs.forEach(function(r,i){tile(x,[r[0]+m,r[1]+top,r[2],r[3]],T[i],u)});
 if(!T.length){x.fillStyle=PL.mute;x.font='400 '+30*u+'px Inter,sans-serif';x.textAlign='center';x.fillText('Add a tile to start',W/2,H/2);x.textAlign='left'}}
var EXTRA={
 'Sleep':['Sleep eight hours like it is training','In bed by 10:30','No screens after nine','Wake up at the same time every day','Cool, dark, quiet room','Wind down for twenty minutes'],
 'Recovery':['Rehab is training','Train while they rest','Stretch every night','Walk thirty minutes a day','Come back right, not fast','Listen to my body'],
 'Mindset':['Top one percent habits, daily','Be so consistent it looks boring','Discipline over motivation','One page, one walk, one step daily','Win the morning','Earn it quietly'],
 'Food':['Eat like an athlete','Protein at every meal','Cook most meals at home','Water before coffee','Real food, mostly plants','Plan the week on Sunday'],
 'Trips':['2027 Ladakh','Ride a century','Run a destination race','One mountain this year','A trek I have to train for','A weekend on the bike']};
var PRE=(function(){var o={},k;for(k in EXTRA)o[k]=EXTRA[k];for(k in PACK)o[k]=PACK[k];return o})();
function presetSel(inp,t,i){var s=el('select',{'aria-label':'Tile '+(i+1)+' preset lines',class:'vbpre'});s.append(el('option',{value:''},'Pick a line\u2026'));
 Object.keys(PRE).forEach(function(g){var og=el('optgroup',{label:g});PRE[g].forEach(function(l){og.append(el('option',{value:l},l))});s.append(og)});
 s.onchange=function(){if(!s.value)return;t.text=s.value.slice(0,60);inp.value=t.text;s.value='';save();prev()};return s}
function el(t,a,h){var e=document.createElement(t);for(var k in a)e.setAttribute(k,a[k]);if(h!=null)e.textContent=h;return e}
function render(){
 var b=B(),box=$('vb-tiles');box.textContent='';
 Object.keys(PAL).forEach(function(k){$('vb-p-'+k).setAttribute('aria-pressed',k===S.palette)});
 HZ.forEach(function(h){$('vb-h-'+h[0]).setAttribute('aria-pressed',h[0]===S.horizon)});
 b.tiles.forEach(function(t,i){var row=el('div',{class:'vbt'});
  var inp=el('input',{maxlength:'60','aria-label':'Tile '+(i+1)+' text'});inp.value=t.text;
  inp.oninput=function(){t.text=inp.value;save();prev()};
  var tn=el('button',{class:'btn ghost sm',type:'button','aria-label':'Change tile colour'},t.tone);
  tn.onclick=function(){t.tone=ORDER[(ORDER.indexOf(t.tone)+1)%ORDER.length];tn.textContent=t.tone;save();prev()};
  var rm=el('button',{class:'x',type:'button','aria-label':'Remove tile'},'\u00d7');
  rm.onclick=function(){b.tiles.splice(i,1);save();render()};
  var cell=el('div',{class:'vbc'});var sz=el('select',{'aria-label':'Tile '+(i+1)+' shape',class:'vbpre'});[['','Shape: auto'],['small','Small'],['wide','Wide (long)'],['tall','Tall (vertical)'],['big','Big']].forEach(function(o){var op=el('option',{value:o[0]},o[1]);if((t.size||'')===o[0])op.selected=true;sz.append(op)});sz.onchange=function(){t.size=sz.value;save();render()};var rr=el('div',{class:'vbr2'});rr.append(presetSel(inp,t,i),sz);cell.append(inp,rr);row.append(cell,tn,rm);box.append(row)});
 var d=daily();
 $('vb-count').textContent=b.tiles.length+' of '+MAX+' tiles'+(d?' + today\'s prompt':'');
 $('vb-today').textContent=d?'Today: '+d.text:(S.daily?'Your board is full, so today\'s prompt is skipped.':'');
 $('vb-keep').style.display=d?'':'none';$('vb-daily').checked=!!S.daily;
 $('vb-title').value=b.title;$('vb-title').placeholder=period(S.horizon).title;$('vb-lay').value=S.layout;prev()}
var raf;function prev(){cancelAnimationFrame(raf);raf=requestAnimationFrame(function(){draw($('vb-cv'),540,675,'share')})}
function add(text){var b=B();if(b.tiles.length>=MAX){$('vb-msg').textContent='Six tiles is the limit. Remove one first.';return}
 $('vb-msg').textContent='';b.tiles.push({text:text||'',tone:TONES[b.tiles.length%TONES.length]});save();render()}
var used={};
function fromTheme(){var th=$('vb-theme').value,l=PACK[th],i,tries=0;
 do{i=Math.floor(Math.random()*l.length);tries++}while(used[th+i]&&tries<30);used[th+i]=1;add(l[i])}
function out(w,h,mode,name){var cv=document.createElement('canvas');draw(cv,w,h,mode);
 cv.toBlob(function(b){var f=new File([b],name,{type:'image/png'});
  if(mode==='share'&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(function(){})}
  else{var a=el('a',{href:URL.createObjectURL(b),download:name});document.body.append(a);a.click();a.remove()}},'image/png')}
function phoneSize(){var v=$('vb-phone').value.split('x');return[+v[0],+v[1]]}
function init(){
 if(!$('vision'))return;load();
 var th=$('vb-theme');Object.keys(PACK).forEach(function(k){th.append(el('option',{value:k},k))});
 LAY.forEach(function(k){$('vb-lay').append(el('option',{value:k},k))});
 var ph=$('vb-phone');ph.innerHTML=(window.DEVICES?DEVICES.options(''):'');
 if($('vb-find'))$('vb-find').oninput=function(){DEVICES.fill(ph,this.value);prev()};
 Object.keys(PAL).forEach(function(k){$('vb-p-'+k).onclick=function(){S.palette=k;save();render()}});
 HZ.forEach(function(h){$('vb-h-'+h[0]).onclick=function(){S.horizon=h[0];save();render()}});
 $('vb-daily').onchange=function(){S.daily=this.checked;save();render()};
 $('vb-keep').onclick=function(){var d=daily();if(d){B().tiles.push({text:d.text,tone:d.tone});save();render()}};
 $('vb-theme-go').onclick=fromTheme;$('vb-blank').onclick=function(){add('')};
 $('vb-title').oninput=function(){B().title=this.value;save();prev()};
 $('vb-lay').onchange=function(){S.layout=this.value;save();prev()};
 $('vb-png').onclick=function(){out(1080,1350,'share','vision-board-'+S.horizon+'.png')};
 $('vb-wall').onclick=function(){var s=phoneSize();out(s[0],s[1],'wall','vision-wallpaper-'+S.horizon+'.png')};
 $('vb-sample').onclick=function(){var T=['train while they rest','sleep 8 hours like it\'s training','rehab is training','eat like an athlete','one page, one walk, one step daily','2027 ladakh'];B().tiles=T.slice(0,MAX).map(function(x,i){return{text:x,tone:TONES[i%TONES.length]}});save();render()};
 $('vb-clear').onclick=function(){B().tiles=[];save();render()};
 render();if(document.fonts)Promise.all(['40px "Instrument Serif"','italic 40px "Instrument Serif"','40px Fraunces','40px Newsreader','40px Inter'].map(function(f){return document.fonts.load(f)})).then(prev,prev)}
init();
})();
