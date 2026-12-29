// Daily check-in: the private edit key stays in the #fragment, which browsers never send to the server; calls are POSTs.
// Opened without a link, it uses the setup saved in this browser.
const $=id=>document.getElementById(id);let key=location.hash.slice(1);if(!key)try{key=localStorage.getItem('sw')||''}catch(e){}
const [ID,EDIT]=key.split('.');let S=null,busy=false;
const call=(op,x)=>fetch('/api/log',{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify(Object.assign({id:ID,edit:EDIT,op},x))}).then(r=>r.json());
const D=864e5,fmt=(t,o)=>new Date(t).toLocaleDateString('en-GB',Object.assign({timeZone:'UTC'},o));
// like the wallpaper: a challenge's day 1 is the first Monday on or after its start
const dayOne=g=>{const s=Date.parse(g.start);return g.days?s+((8-new Date(s).getUTCDay())%7)*D:s};
function paint(r){S=r;const g=r.goal,s0=g.start?dayOne(g):0,day=s0?Math.floor((Date.parse(r.today)-s0)/D)+1:0;$('name').textContent=g.name||'Today';
  const at=!g.days||!s0?'':day<1?'PREPARATION WEEK · DAY 1 IS '+fmt(s0,{weekday:'short',day:'numeric',month:'short'}).toUpperCase():'DAY '+Math.min(day,g.days)+' OF '+g.days;
  $('day').textContent=[r.attempt>1?'ATTEMPT '+r.attempt:'',at,r.streak>1?r.streak+' DAY STREAK':''].filter(Boolean).join('  ·  ');
  $('go').disabled=false;$('go').classList.toggle('on',r.done);$('go').textContent=r.done?'Done today ✓':'I did it today';
  $('wk').replaceChildren(...r.last7.map(x=>{const b=document.createElement('button');b.type='button';b.className=x.done?'on':'';b.dataset.d=x.date;b.setAttribute('aria-pressed',x.done);b.setAttribute('aria-label',fmt(x.date,{weekday:'long',day:'numeric',month:'long'}));b.append(fmt(x.date,{weekday:'narrow'}),document.createElement('br'),fmt(x.date,{day:'numeric'}));return b}));
  $('fill').hidden=!(r.look==='grid'&&r.fill!=='trained');
  $('lists').replaceChildren(...r.lists.flatMap(l=>{const h=document.createElement('h2');h.textContent=l.label;return [h,...l.items.map((it,k)=>{const e=document.createElement('label'),i=document.createElement('input'),t=document.createElement('span');e.className='it';i.type='checkbox';i.checked=it.on;i.dataset.c=l.card;i.dataset.k=k;t.textContent=it.text;e.append(i,t);return e})]}));
  $('kmbox').hidden=!r.manual;$('kmw').textContent='This week: '+['run','ride','swim'].filter(s=>r.week[s]).map(s=>s+' '+r.week[s]+' km').join(', ')||'';if(!r.week.run&&!r.week.ride&&!r.week.swim)$('kmw').textContent='Nothing logged this week yet.';
  $('restart').style.display=g.days?'':'none';$('recap').href='/api/wallpaper?id='+encodeURIComponent(ID)+'&recap=1';$('edit').href='/#'+key}
// one request at a time; on any failure the page goes back to what is really saved
async function act(op,x,ok){if(busy)return;busy=true;let r;try{r=await call(op,x)}catch(e){r={error:'No connection. Try again.'}}busy=false;
  if(r.error){$('msg').textContent=r.error==='bad link'?'This link does not work. Open your edit link on the setup page and copy the check-in link again.':r.error;if(S)paint(S);return false}
  paint(r);$('msg').textContent=typeof ok==='function'?ok(r):ok||'';return true}
if(!ID||!EDIT){$('name').textContent='Today';$('msg').innerHTML='<a href="/#login">Log in</a> first, or open this page from the check-in link on your setup page.'}else act('list');
$('go').onclick=()=>{$('go').disabled=true;act(S&&S.done?'undone':'done',{},r=>r.done?'Nice. Tap again to undo.':'Undone.')};
$('wk').onclick=e=>{const b=e.target.closest('[data-d]');if(b)act(b.className==='on'?'undone':'done',{date:b.dataset.d})};
$('lists').onchange=e=>{const i=e.target,l=S.lists.find(x=>x.card===+i.dataset.c);act('tick',{card:+i.dataset.c,item:+i.dataset.k,text:l.items[+i.dataset.k].text,on:i.checked})};
$('fillgo').onclick=()=>act('fill',{},'Done. From now on only the days you mark, or train, light up.');
$('kmgo').onclick=async()=>{const km=+$('km').value;if(!(km>0)){$('msg').textContent='Enter the km first.';$('km').focus();return}if(await act('add',{sport:$('sp').value,km},'Logged '+km+' km.'))$('km').value=''};
$('restart').onclick=()=>{const t=Date.parse(S.today),one=dayOne({days:1,start:S.today}),w=one===t?'today':fmt(one,{weekday:'long',day:'numeric',month:'long'});if(confirm('Restart this challenge? Day 1 will be '+w+' and your attempt number goes up by one.'))act('restart',{},'Restarted. Day 1 is '+w+'.')};
