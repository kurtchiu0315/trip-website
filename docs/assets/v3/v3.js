/* v3 共用程式：window.V3、分頁列、「更多」抽屜 */
(function () {
  var root = document.documentElement;
  var m = (root.className || '').match(/\bv2-(home|final|map|checklist|budget|stay)\b/);
  var page = m ? m[1] : '';
  var PFX = '2027-01:v3.';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---- 時間 ---- */
  function now() {
    var mm = location.search.match(/[?&]now=(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (mm) return new Date(+mm[1], +mm[2] - 1, +mm[3], +mm[4], +mm[5], 0);
    return new Date();
  }
  function dayIndex() {
    var d = now();
    var t = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    var s = new Date(2027, 0, 7).getTime();
    var n = Math.round((t - s) / 86400000) + 1;
    return n >= 1 && n <= 11 ? n : 0;
  }

  /* ---- 儲存 ---- */
  var store = {
    get: function (k, def) {
      try {
        var v = localStorage.getItem(PFX + k);
        return v == null ? def : JSON.parse(v);
      } catch (e) { return def; }
    },
    set: function (k, v) {
      try { localStorage.setItem(PFX + k, JSON.stringify(v)); } catch (e) {}
    }
  };

  /* ---- 抽屜 ---- */
  var backdrop = el('div', 'v3-backdrop');
  document.body.appendChild(backdrop);
  var current = null;
  var lastFocus = null;

  function sheet(opts) {
    opts = opts || {};
    var s = el('div', 'v3-sheet');
    if (opts.id) s.id = opts.id;
    s.setAttribute('role', 'dialog');
    s.setAttribute('aria-modal', 'true');
    s.setAttribute('aria-label', opts.title || '');
    s.tabIndex = -1;
    s.appendChild(el('div', 'v3-sheet-handle'));
    if (opts.title) s.appendChild(el('h2', 'v3-sheet-title', opts.title));
    var body = el('div', 'v3-sheet-body');
    if (opts.body != null) {
      if (typeof opts.body === 'string') body.innerHTML = opts.body;
      else body.appendChild(opts.body);
    }
    s.appendChild(body);
    document.body.appendChild(s);
    /* 抽屜開著時，背後的頁面不能被 Tab 到（aria-modal） */
    function setInert(on) {
      try {
        Array.prototype.forEach.call(document.body.children, function (c) {
          if (c === s || c === backdrop || /^(SCRIPT|STYLE|LINK)$/.test(c.tagName)) return;
          if (c.classList && c.classList.contains('v3-sheet')) return;
          if (on) { if (!c.hasAttribute('inert')) { c.setAttribute('inert', ''); c.setAttribute('data-v3-inert', '1'); } }
          else if (c.getAttribute('data-v3-inert')) { c.removeAttribute('inert'); c.removeAttribute('data-v3-inert'); }
        });
      } catch (e) {}
    }
    var api = { el: s, open: open, close: close, toggle: function () { (current === api ? close : open)(); } };
    function open() {
      if (current && current !== api) current.close();
      current = api;
      lastFocus = document.activeElement;
      s.classList.add('is-open');
      backdrop.classList.add('is-open');
      root.classList.add('v3-lock');
      if (opts.id) {
        var t = document.querySelector('[aria-controls="' + opts.id + '"]');
        if (t) t.setAttribute('aria-expanded', 'true');
      }
      /* 抽屜開啟瞬間還是 visibility:hidden，focus 會無效：等它可見再移焦點 */
      setTimeout(function () { if (current === api) { try { s.focus({ preventScroll: true }); } catch (e) {} } }, 60);
      setInert(true);
    }
    function close() {
      if (current !== api) return;
      current = null;
      s.classList.remove('is-open');
      backdrop.classList.remove('is-open');
      root.classList.remove('v3-lock');
      setInert(false);
      if (opts.id) {
        var t = document.querySelector('[aria-controls="' + opts.id + '"]');
        if (t) t.setAttribute('aria-expanded', 'false');
      }
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    }
    return api;
  }
  backdrop.addEventListener('click', function () { if (current) current.close(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && current) current.close();
  });

  /* ---- toast ---- */
  var toastEl = null, toastTimer = 0;
  function toast(text) {
    if (!toastEl) {
      toastEl = el('div', 'v3-toast');
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-show'); }, 2500);
  }

  /* ---- 「更多」抽屜 ---- */
  var toolSec = el('div', 'v3-sec');
  toolSec.hidden = true;
  toolSec.appendChild(el('h3', 'v3-sec-title', '這一頁'));
  var toolBody = el('div', 'v3-sec-body');
  toolSec.appendChild(toolBody);
  var tools = [];

  function refreshTools() {
    toolSec.hidden = !toolBody.children.length;
  }
  function addTool(o) {
    o = o || {};
    var b = el('button', 'v3-btn');
    b.type = 'button';
    if (o.icon) { var i = el('span', null, o.icon); i.setAttribute('aria-hidden', 'true'); b.appendChild(i); }
    b.appendChild(document.createTextNode(o.label || ''));
    b.addEventListener('click', function (e) {
      moreSheet.close();
      if (o.onClick) o.onClick(e);
    });
    tools.push({ node: b, order: o.order == null ? 100 : o.order, seq: tools.length });
    tools.sort(function (a, c) { return a.order - c.order || a.seq - c.seq; });
    var idx = tools.indexOf(tools.filter(function (t) { return t.node === b; })[0]);
    var ref = toolBody.children[idx] || null;
    toolBody.insertBefore(b, ref);
    refreshTools();
    return b;
  }
  function addToolNode(node) {
    if (!node) return;
    node.classList.add('v3-tool-node');
    toolBody.appendChild(node);
    refreshTools();
  }

  /* ---- 讀 v2 選單，建分頁列 ---- */
  var links = {};
  var as = document.querySelectorAll('.v2-menu a');
  for (var i = 0; i < as.length; i++) {
    var h = as[i].getAttribute('href') || '';
    var key = /(^|\/)final\/index\.html$/.test(h) ? 'final' :
      /(^|\/)map\/index\.html$/.test(h) ? 'map' :
      /(^|\/)checklist\/index\.html$/.test(h) ? 'checklist' :
      /(^|\/)budget\/index\.html$/.test(h) ? 'budget' :
      /(^|\/)stay\/index\.html$/.test(h) ? 'stay' :
      /(^|\/)index\.html$/.test(h) ? 'home' : '';
    if (key && !links[key]) links[key] = h;
  }

  var tab = el('nav', 'v3-tab');
  tab.setAttribute('aria-label', '主選單');
  [['home', '⛩️', '首頁'], ['final', '📅', '行程'], ['map', '🗺️', '地圖'], ['checklist', '✅', '清單'],
    ['budget', '💴', '預算'], ['stay', '🛂', 'VJW 預填']].forEach(function (d) {   // 後兩個只在寬螢幕顯示（.v3-wide），手機在「更多」裡
    var a = el('a', d[0] === 'budget' || d[0] === 'stay' ? 'v3-wide' : null);
    a.href = links[d[0]] || '#';
    var ic = el('span', 'v3-ic', d[1]); ic.setAttribute('aria-hidden', 'true');
    a.appendChild(ic);
    a.appendChild(el('span', 'v3-lb', d[2]));
    if (d[0] === page) a.setAttribute('aria-current', 'page');
    tab.appendChild(a);
  });
  var moreBtn = el('button');
  moreBtn.type = 'button';
  moreBtn.setAttribute('data-more', '');
  moreBtn.setAttribute('aria-haspopup', 'dialog');
  moreBtn.setAttribute('aria-expanded', 'false');
  moreBtn.setAttribute('aria-controls', 'v3-more');
  var mic = el('span', 'v3-ic', '☰'); mic.setAttribute('aria-hidden', 'true');
  moreBtn.appendChild(mic);
  moreBtn.appendChild(el('span', 'v3-lb', '更多'));
  tab.appendChild(moreBtn);
  document.body.appendChild(tab);

  var moreBody = el('div');
  moreBody.appendChild(toolSec);
  var pageSec = el('div', 'v3-sec v3-narrow');
  pageSec.appendChild(el('h3', 'v3-sec-title', '其他頁面'));
  var pageBody = el('div', 'v3-sec-body');
  [['budget', '💴', '預算'], ['stay', '🛂', 'Visit Japan Web 預填資訊']].forEach(function (d) {
    if (!links[d[0]]) return;
    var a = el('a', 'v3-btn');
    a.href = links[d[0]];
    var ic = el('span', null, d[1]); ic.setAttribute('aria-hidden', 'true');
    a.appendChild(ic);
    a.appendChild(document.createTextNode(d[2]));
    if (d[0] === page) a.setAttribute('aria-current', 'page');
    pageBody.appendChild(a);
  });
  pageSec.appendChild(pageBody);
  moreBody.appendChild(pageSec);
  var back = el('button', 'v3-btn v3-btn-quiet', '↩ 回到舊版介面（v2）');
  back.type = 'button';
  back.addEventListener('click', function () { window.tripUI('v2'); });
  moreBody.appendChild(back);

  var moreSheet = sheet({ id: 'v3-more', title: '更多', body: moreBody });
  moreBtn.addEventListener('click', function () { moreSheet.toggle(); });

  window.V3 = {
    page: page, now: now, dayIndex: dayIndex, sheet: sheet,
    addTool: addTool, addToolNode: addToolNode, store: store, toast: toast
  };
})();
