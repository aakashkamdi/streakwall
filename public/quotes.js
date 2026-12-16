(function(){
var CATS=[['all','All'],['naval','Naval'],['goggins','Goggins'],['osho','Osho'],['tweets','Tweets'],['thinkers','Thinkers'],['mavericks','Mavericks']];
var STY={mono:{n:'Mono',a:'#0b0b0c',b:'#0b0b0c',fg:'#f2f0ea',mu:'#8a8a8e'},earth:{n:'Earth',a:'#2a2118',b:'#17110c',fg:'#efe3d0',mu:'#a8947a'},mist:{n:'Mist',a:'#e9ebee',b:'#d7dbe1',fg:'#16181c',mu:'#6a7079'},blue:{n:'Night blue',a:'#0b1426',b:'#060a14',fg:'#e6eeff',mu:'#6f86b0'}};
var SZ={iphone:{n:'iPhone',w:1179,h:2556,wall:1},android:{n:'Android',w:1080,h:2400,wall:1},square:{n:'Square',w:1080,h:1080},story:{n:'Story',w:1080,h:1920}};
var $=function(s){return document.querySelector(s)};
var core=[],bulk=null,mode='v',cat='all',term='',shown=40,cur=null,sty='mono',siz='iphone',PAGE=40;
var norm=function(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')};
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
// same rule as lib/qpick.js: new quote at midnight India time
function dayNum(){return Math.floor((Date.now()+19800000)/864e5)}
function daily(c){var pool=c==='all'?core:core.filter(function(q){return q.c===c});if(!pool.length)return null;var n=pool.length,st=n%97===0?89:97;return pool[(dayNum()*st+13)%n]}
function link(q){return q.s?' <a href="'+esc(q.s)+'" target="_blank" rel="noopener">source</a>':''}
function row(q,i,b){var st=q.story?'<div class="story" hidden>'+esc(q.story)+' <a href="'+esc(q.ss)+'" target="_blank" rel="noopener">Wikipedia</a></div>':'';
 return '<li class="q" data-i="'+i+'" data-b="'+(b?1:0)+'"><div class="t">'+esc(q.t)+'</div><div class="m"><span>'+esc(q.a)+(b?'':link(q))+'</span><span class="act">'+(q.story?'<button data-a="story">THE STORY</button>':'')+'</span></div>'+st+'</li>'}
var AN=null,loading=false;
function loadBulk(){if(bulk||loading)return;loading=true;fetch('/quotes-bulk.json').then(function(r){return r.json()}).then(function(k){bulk=k;AN=k.a.map(norm);render()}).catch(function(){loading=false})}
function results(){var n=norm(term.trim()),out=[],i,q;
 for(i=0;i<core.length;i++){q=core[i];if((cat==='all'||q.c===cat)&&(!n||norm(q.t+' '+q.a).indexOf(n)>-1))out.push([q,i,0])}
 var more=false;
 if(bulk&&cat==='all'){var Q=bulk.q,lim=shown+1;for(var j=0;j<Q.length&&out.length<lim+core.length;j++){var r=Q[j];if(!n||AN[r[0]].indexOf(n)>-1||norm(r[1]).indexOf(n)>-1)out.push([{t:r[1],a:bulk.a[r[0]]},j,1])}more=j<Q.length}
 out.more=more;return out}
var An;function render(){
 var r=results();$('#cnt').textContent=r.length?(r.more?'Showing '+Math.min(shown,r.length).toLocaleString()+' of many':r.length.toLocaleString()+(r.length===1?' quote':' quotes')):'';
 $('#list').innerHTML=r.length?r.slice(0,shown).map(function(x){return row(x[0],x[1],x[2])}).join(''):'<div class="empty">'+(loading&&!bulk?'Searching…':'Nothing matches.')+'</div>';
 $('#more').hidden=!(r.length>shown||r.more)}
function chips(){$('#chips').innerHTML=CATS.map(function(c){return '<button class="chip" role="tab" data-k="'+c[0]+'" aria-selected="'+(c[0]===cat)+'">'+c[1]+'</button>'}).join('')}
/* daily link */
function dailyUI(){var sel=$('#dp');
 sel.innerHTML=(window.DEVICES?DEVICES.options(''):'');
 if(sel.options.length)sel.selectedIndex=0;
 $('#dfind').oninput=function(){DEVICES.fill(sel,this.value)};
$('#dc').innerHTML=CATS.map(function(c){return '<option value="'+c[0]+'">'+(c[0]==='all'?'All quotes':c[1])+'</option>'}).join('');
 function ls(k){try{return localStorage.getItem(k)||''}catch(e){return ''}}
 function vb(){try{var S=JSON.parse(ls('sw-vision-v1')),hz=S.horizon||'year',bd=S.boards&&S.boards[hz];if(!bd||!bd.tiles||!bd.tiles.length)return '';var o={p:S.palette,h:hz,l:S.layout,ti:bd.title||'',t:bd.tiles.slice(0,6).map(function(t){return [t.text,t.tone,t.size||'']}),d:S.daily===false?0:1};return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}catch(e){return ''}}
 var sid=ls('sw').split('.')[0];if(sid)$('#dd').value=sid;
 function up(){var m=$('#dm').value,a=[],id=$('#dd').value.trim(),v=vb(),note='';
  $('#idrow').hidden=!(m==='streak'||m==='rotate');
  if(m==='streak'){if(id)a.push('id='+encodeURIComponent(id));else note='Add your streak id to build this link.'}
  else{a.push('mode='+m);if(m==='rotate'&&id)a.push('id='+encodeURIComponent(id));if((m==='vision'||m==='rotate')&&v)a.push('vb='+v);
   if(m==='vision'&&!v)note='No vision board saved on this device yet. Make one on the Vision board page first.';}
  if($('#dp').value!=='1080x2400')a.push('phone='+$('#dp').value);
  if(m==='quotes'||m==='rotate'){if($('#ds').value!=='mono')a.push('style='+$('#ds').value);if($('#dc').value!=='all')a.push('cat='+$('#dc').value);if($('#dl').value)a.push('left='+$('#dl').value)}
  $('#dnote').textContent=note||(m==='rotate'?'Rotates through the modes this link has data for.':'');
  var u=location.origin+'/wallpaper.png'+(a.length?'?'+a.join('&'):'');$('#du').textContent=u;if(note&&m!=='rotate')$('#di').removeAttribute('src');else $('#di').src=u}
 ['#dm','#dp','#ds','#dc','#dl'].forEach(function(s){$(s).onchange=up});$('#dd').oninput=up;up();
 $('#dcp').onclick=function(){var b=this;navigator.clipboard.writeText($('#du').textContent).then(function(){b.textContent='COPIED';setTimeout(function(){b.textContent='COPY'},1400)}).catch(function(){})}}
function init(){fetch('/quotes-core.json').then(function(r){return r.json()}).then(function(j){core=j;
 
 var d=daily('all');$('#qt').textContent=d.t;$('#qb').textContent=d.a;
 chips();render();dailyUI();
 $('#chips').onclick=function(e){var b=e.target.closest('.chip');if(!b)return;cat=b.dataset.k;shown=PAGE;chips();render()};
 $('#q').oninput=function(e){term=e.target.value;shown=PAGE;if(term)loadBulk();render()};$('#q').onfocus=loadBulk;
 
 $('#more').onclick=function(){shown+=PAGE*2;loadBulk();render()};
 $('#list').onclick=function(e){var b=e.target.closest('button'),li=e.target.closest('li.q');if(!li)return;var i=+li.dataset.i,bq=li.dataset.b==='1',q=bq?{t:bulk.q[i][1],a:bulk.a[bulk.q[i][0]]}:core[i];
  if(b&&b.dataset.a==='story'){var s=li.querySelector('.story');s.hidden=!s.hidden;return}
  };
 })}
init()})();
