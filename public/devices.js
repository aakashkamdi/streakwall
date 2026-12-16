// One device list for every surface that draws a wallpaper.
// Grouped by brand, one entry per distinct resolution, every model that shares it named in the label.
(function(){
  var P=window.PHONES||{},ALL=[],models=0;
  Object.keys(P).forEach(function(b){
    var g={};models+=P[b].length;
    P[b].forEach(function(p){var k=p[1]+'x'+p[2];(g[k]=g[k]||[]).push(p[0])});
    Object.keys(g).forEach(function(k){ALL.push({brand:b,res:k,label:(b==='iPhone'?'iPhone ':'')+g[k].join(' / ')+' \u2014 '+k})});
  });
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function options(q){var toks=String(q||'').trim().toLowerCase().split(/\s+/).filter(Boolean),by={};
    ALL.filter(function(e){var l=e.label.toLowerCase();return toks.every(function(t){return l.indexOf(t)>=0})}).forEach(function(e){(by[e.brand]=by[e.brand]||[]).push(e)});
    return Object.keys(by).map(function(b){return '<optgroup label="'+esc(b)+'">'+by[b].map(function(e){return '<option value="'+e.res+'">'+esc(e.label)+'</option>'}).join('')+'</optgroup>'}).join('')}
  function fill(sel,q){if(!sel)return null;var keep=sel.value;sel.innerHTML=options(q);
    if(!sel.options.length)return null;
    var has=false;for(var i=0;i<sel.options.length;i++)if(sel.options[i].value===keep){has=true;break}
    if(has)sel.value=keep;else sel.selectedIndex=0;
    return sel.value}
  function find(res){for(var i=0;i<ALL.length;i++)if(ALL[i].res===res)return ALL[i];return null}
  window.DEVICES={ALL:ALL,count:{models:models,entries:ALL.length},options:options,fill:fill,find:find};
})();
