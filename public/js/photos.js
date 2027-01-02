const $=i=>document.getElementById(i);
$('brand').innerHTML=DEVICES.brands().map(b=>`<option>${b}</option>`).join('');
function render(){const v=DEVICES.fillBrand($('model'),$('brand').value);if(v){frame(v);upd()}}
$('brand').onchange=render;
// the board counts once it is finished, not on every letter typed
let pin='';$('board').onchange=()=>{pin=$('board').value.trim().replace(/^(https?:\/\/)?([a-z]+\.)*pinterest\.[a-z.]+\//i,'').split(/[?#]/)[0].replace(/\/+$/,'');upd()};
function url(){const [src,t0]=$('src').value.split(':'),theme=src==='pinterest'?pin:t0,q=new URLSearchParams({mode:'photo',src,phone:$('model').value});if(theme)q.set('theme',theme);
  if($('quote').value==='0')q.set('quote','0');
  if($('left').value)q.set('left',$('left').value);const n=$('gname').value.trim(),d=$('gdate').value;if(n&&d)q.append('goal',n+':'+d);
  return location.origin+'/wallpaper.png?'+q.toString();}
function frame(r){const [w,h]=String(r||'').split('x').map(Number),img=$('pv');if(!w||!h)return;
 const wide=w>h,tab=Math.min(w,h)/Math.max(w,h)>=0.6,W=wide?300:(tab?172:150);
 // an explicit height keeps the frame in the screen's shape even when the flex row would shrink it
 img.style.aspectRatio=w+'/'+h;img.style.width=W+'px';img.style.height=Math.round(W*h/w)+'px';
 img.style.flex='0 0 auto';img.style.borderRadius=tab?'20px':'18px';}
let t;function upd(){$('pinbox').hidden=$('src').value!=='pinterest';const u=url();$('url').textContent=u;clearTimeout(t);t=setTimeout(()=>{$('pv').src=u},300);}
$('model').onchange=()=>{frame($('model').value);upd()};document.addEventListener('input',upd);
$('copy').onclick=()=>{const b=$('copy'),done=x=>{b.textContent=x;setTimeout(()=>b.textContent='Copy',1500)};(navigator.clipboard?navigator.clipboard.writeText($('url').textContent):Promise.reject()).then(()=>done('Copied'),()=>done('Select it'))};
render();upd();
