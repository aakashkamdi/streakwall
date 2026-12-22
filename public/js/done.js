// Daily check-in: the private edit key stays in the #fragment, which browsers never send to the server; calls are POSTs.
const $=id=>document.getElementById(id),[ID,EDIT]=location.hash.slice(1).split('.');let S=null;
const call=op=>fetch('/api/log',{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify({id:ID,edit:EDIT,op})}).then(r=>r.json());
function paint(r){if(r.error){$('msg').textContent=r.error==='bad link'?'This link does not work. Open your edit link on the setup page and copy the check-in link again.':r.error;return}
  S=r;$('name').textContent=r.goal.name||'Today';const D=864e5;
  // like the wallpaper: a challenge's day 1 is the first Monday on or after its start; days before it are a preparation week
  let s0=r.goal.start?Date.parse(r.goal.start):0;if(s0&&r.goal.days)s0+=((8-new Date(s0).getUTCDay())%7)*D;const day=s0?Math.floor((Date.parse(r.today)-s0)/D)+1:0;
  const prep=r.goal.days&&s0&&day<1?'PREPARATION WEEK · DAY 1 IS '+new Date(s0).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).toUpperCase():'';
  $('day').textContent=[r.attempt>1?'ATTEMPT '+r.attempt:'',prep||(r.goal.days&&day>0?'DAY '+Math.min(day,r.goal.days)+' OF '+r.goal.days:'')].filter(Boolean).join('  ·  ');
  $('go').disabled=false;$('go').classList.toggle('on',r.done);$('go').textContent=r.done?'Done today ✓':'I did it today';
  $('restart').style.display=r.goal.days?'':'none';$('recap').href='/api/wallpaper?id='+encodeURIComponent(ID)+'&recap=1';}
if(!ID||!EDIT){$('msg').textContent='Open this page from the link on your setup page.'}else call('list').then(paint).catch(()=>$('msg').textContent='No connection. Try again.');
$('go').onclick=()=>{$('go').disabled=true;call(S&&S.done?'undone':'done').then(r=>{paint(r);if(!r.error)$('msg').textContent=r.done?'Nice. Tap again to undo.':'Undone.'}).catch(()=>{$('go').disabled=false;$('msg').textContent='No connection. Try again.'})};
$('restart').onclick=()=>{if(!confirm('Restart from day 1 today? Your attempt number goes up by one.'))return;call('restart').then(r=>{if(r.error)return paint(r);call('list').then(x=>{paint(x);$('msg').textContent='Restarted. Day 1 is today.'})})};
