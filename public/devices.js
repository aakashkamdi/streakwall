// One device list for every surface that draws a wallpaper.
// Brand first, then one entry per distinct resolution with every model that shares it named in the label.
(function () {
  var P = window.PHONES || {};
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function entries(b) {
    var g = {};
    (P[b] || []).forEach(function (p) { var k = p[1] + 'x' + p[2]; (g[k] = g[k] || []).push(p[0]) });
    return Object.keys(g).map(function (k) { return { brand: b, res: k, label: (b === 'iPhone' ? 'iPhone ' : '') + g[k].join(' / ') + ' \u2014 ' + k } });
  }
  var ALL = [];
  Object.keys(P).forEach(function (b) { ALL = ALL.concat(entries(b)) });
  function brands() { return Object.keys(P) }
  function html(list) { return list.map(function (e) { return '<option value="' + e.res + '">' + esc(e.label) + '</option>' }).join('') }
  function optionsAll() {
    return Object.keys(P).map(function (b) { return '<optgroup label="' + esc(b) + '">' + html(entries(b)) + '</optgroup>' }).join('');
  }
  function fill(sel, list) {
    if (!sel) return null;
    var keep = sel.value;
    sel.innerHTML = html(list || ALL);
    if (!sel.options.length) return null;
    var has = false;
    for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === keep) { has = true; break }
    if (has) sel.value = keep; else sel.selectedIndex = 0;
    return sel.value;
  }
  function fillBrand(sel, b) { return fill(sel, entries(b)) }
  function find(res) { for (var i = 0; i < ALL.length; i++) if (ALL[i].res === res) return ALL[i]; return null }
  window.DEVICES = { brands: brands, entries: entries, ALL: ALL, html: html, optionsAll: optionsAll, fill: fill, fillBrand: fillBrand, find: find };
})();
