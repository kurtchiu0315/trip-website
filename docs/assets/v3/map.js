/* v3 地圖頁：把既有控制項搬進日期／圖層抽屜；不改 map.js */
(function () {
  'use strict';
  if (!window.V3 || !document.documentElement.classList.contains('v3-map')) return;
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function dayChips() { return Array.prototype.slice.call(document.querySelectorAll('#dayChips .chip')); }
  function closeFlex() {
    var t = document.querySelector('.flex-toggle[aria-expanded="true"]');
    if (t) t.click();
  }
  function openSheet(s) { closeFlex(); s.open(); }

  var daySheet, layerSheet;

  /* 2. 日期 */
  function setupDay() {
    daySheet = V3.sheet({ id: 'v3-day', title: '選擇日期', body: $('dayChips') });
    var bar = el('div', 'v3-daybar');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', '日期');
    var prev = el('button', 'v3-day-step', '‹'); prev.type = 'button'; prev.setAttribute('aria-label', '前一天');
    var cur = el('button', 'v3-day-cur'); cur.type = 'button';
    cur.setAttribute('aria-haspopup', 'dialog'); cur.setAttribute('aria-expanded', 'false'); cur.setAttribute('aria-controls', 'v3-day');
    var next = el('button', 'v3-day-step', '›'); next.type = 'button'; next.setAttribute('aria-label', '後一天');
    bar.appendChild(prev); bar.appendChild(cur); bar.appendChild(next);
    document.body.appendChild(bar);

    function idx() {
      var cs = dayChips();
      for (var i = 0; i < cs.length; i++) if (cs[i].getAttribute('aria-pressed') === 'true') return i;
      return 0;
    }
    function sync() {
      var cs = dayChips(), i = idx();
      cur.textContent = cs[i] ? cs[i].textContent : '全部';
      prev.disabled = i <= 0;
      next.disabled = i >= cs.length - 1;
    }
    prev.addEventListener('click', function () { var cs = dayChips(), i = idx(); if (cs[i - 1]) cs[i - 1].click(); });
    next.addEventListener('click', function () { var cs = dayChips(), i = idx(); if (cs[i + 1]) cs[i + 1].click(); });
    cur.addEventListener('click', function () { openSheet(daySheet); });
    $('dayChips').addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.chip')) daySheet.close();
    });
    new MutationObserver(sync).observe($('dayChips'), { attributes: true, subtree: true, attributeFilter: ['aria-pressed'] });
    sync();
  }

  /* 3. 圖層 */
  function setupLayers() {
    var cat = $('catChips');
    var body = el('div');
    var sec1 = el('div', 'v3-sec');
    sec1.appendChild(el('h3', 'v3-sec-title', '顯示哪些點'));
    sec1.appendChild(cat);
    var sec2 = el('div', 'v3-sec');
    sec2.appendChild(el('h3', 'v3-sec-title', '地圖顯示'));
    var grid = el('div', 'v3-chipgrid');
    var chips = Array.prototype.slice.call(cat.querySelectorAll('.chip'));
    chips.slice(6).forEach(function (c) { grid.appendChild(c); });   /* 前五顆分類＋推薦景點留在 #catChips，其餘開關進第二組 */
    sec2.appendChild(grid);
    var sec3 = el('div', 'v3-sec');
    sec3.appendChild(el('h3', 'v3-sec-title', '圖例'));
    var lg = el('div', 'v3-legend');
    sec3.appendChild(lg);
    sec3.hidden = true;
    body.appendChild(sec1); body.appendChild(sec2); body.appendChild(sec3);

    var reco = chips[5];
    if (reco && /推薦景點\s*0\s*$/.test(reco.textContent)) reco.hidden = true;
    var st = document.createElement('style');   /* [hidden] 要贏過 chip 的 display */
    st.textContent = 'html.v3 .chip[hidden]{display:none !important}';
    document.head.appendChild(st);

    layerSheet = V3.sheet({ id: 'v3-layers', title: '圖層', body: body });
    var btn = el('button', 'v3-layers-btn');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'v3-layers');
    var ic = el('span', null, '🗂️'); ic.setAttribute('aria-hidden', 'true');
    btn.appendChild(ic); btn.appendChild(document.createTextNode('圖層'));
    btn.addEventListener('click', function () { openSheet(layerSheet); });
    document.body.appendChild(btn);

    var legend = document.querySelector('.legend-ctl');
    if (legend) {
      var syncLg = function () {
        lg.innerHTML = legend.innerHTML;
        sec3.hidden = legend.hidden || !lg.children.length;
      };
      new MutationObserver(syncLg).observe(legend, { childList: true, attributes: true, attributeFilter: ['hidden'] });
      syncLg();
    }
  }

  /* 4. 「全部」檢視自動關時間標籤 */
  function setupTimes() {
    var tb = null, auto = false;
    function find() {
      var cs = document.querySelectorAll('.chip.cat');
      for (var i = 0; i < cs.length; i++) if (cs[i].textContent.indexOf('顯示時間') >= 0) return cs[i];
      return null;
    }
    function check() {
      tb = tb || find();
      var all = dayChips()[0];
      if (!tb || !all) return;
      var on = tb.getAttribute('aria-pressed') === 'true';
      if (all.getAttribute('aria-pressed') === 'true') {
        if (on) { auto = true; tb.click(); }
      } else if (auto) {
        auto = false;
        if (!on) tb.click();
      }
    }
    new MutationObserver(check).observe($('dayChips'), { attributes: true, subtree: true, attributeFilter: ['aria-pressed'] });
    check();
  }

  /* 6. 定位鈕、狀態小提示 */
  function setupStatus() {
    var loc = $('locateBtn');
    if (loc) loc.setAttribute('aria-label', '我的位置');
    var s = $('status'), t = 0, first = true;
    new MutationObserver(function () {
      s.classList.add('v3-show');
      clearTimeout(t);
      t = setTimeout(function () { s.classList.remove('v3-show'); }, 3000);
    }).observe(s, { childList: true, characterData: true, subtree: true });
    s.setAttribute('role', 'status');
    s.classList.add('v3-show');
    t = setTimeout(function () { s.classList.remove('v3-show'); }, 3000);
  }

  /* 更多抽屜打開時，把彈性方案面板收起來 */
  function setupMore() {
    var more = document.querySelector('.v3-tab [data-more]');
    if (!more) return;
    new MutationObserver(function () {
      if (more.getAttribute('aria-expanded') === 'true') closeFlex();
    }).observe(more, { attributes: true, attributeFilter: ['aria-expanded'] });
  }

  function wire() {
    [setupDay, setupLayers, setupTimes, setupStatus, setupMore].forEach(function (f) {
      try { f(); } catch (e) { if (window.console) console.warn('v3 map:', f.name, e); }
    });
    requestAnimationFrame(function () { window.dispatchEvent(new Event('resize')); });
  }

  var started = false;
  function tryStart() {
    var box = $('dayChips');
    if (started || !box || !box.querySelector('.chip')) return false;
    started = true;
    wire();
    return true;
  }
  if (!tryStart()) {
    var box = $('dayChips');
    if (box) {
      var mo = new MutationObserver(function () { if (tryStart()) mo.disconnect(); });
      mo.observe(box, { childList: true });
    }
  }
})();
