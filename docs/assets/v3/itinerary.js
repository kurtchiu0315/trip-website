/* v3 行程頁：蓋在 docs/assets/itinerary.js 與 v2/itinerary.js 之上（defer，最後執行）。
   不搬動、不包裝 .timeline-item；不替換 .tl-title／.tl-icon／.tl-plan。每個功能各自 try/catch。 */
(function () {
  'use strict';
  var V3 = window.V3;
  if (!V3 || !document.getElementById('dayNav')) return;
  var root = document.documentElement;
  var nav = document.getElementById('dayNav');
  var main = document.querySelector('main');

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function mk(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function safe(name, fn) { try { fn(); } catch (e) { if (window.console) console.warn('[v3 itinerary] ' + name, e); } }
  function navH() { return nav.getBoundingClientRect().height || 48; }
  function jump(y, smooth) {
    try { window.scrollTo({ top: Math.max(0, y), behavior: smooth ? 'smooth' : 'instant' }); }
    catch (e) { window.scrollTo(0, Math.max(0, y)); }
  }

  var sections = $$('.day-section');
  var TOTAL = sections.length;
  var items = [];                     // 全部卡片（文件順序）
  var facts = typeof WeakMap === 'function' ? new WeakMap() : null;
  var status = new WeakMap();         // item -> { kind, text }
  var autoFlag = false;               // 程式自動展開時不記錄

  function dayNumOf(sec) { return parseInt(sec.id.replace('day-', ''), 10); }
  function isSuggest(it) { return it.classList.contains('is-suggest'); }
  function isNight(it) { return it.classList.contains('is-night'); }
  function isOpen(it) {
    if (isNight(it)) return true;
    return isSuggest(it) ? !it.classList.contains('is-collapsed') : !it.classList.contains('v3-closed');
  }

  /* ---------- 展開狀態（sessionStorage） ---------- */
  var OPEN_KEY = '2027-01:v3.open';
  function readOpen() { try { return JSON.parse(sessionStorage.getItem(OPEN_KEY)) || []; } catch (e) { return []; } }
  function writeOpen(a) { try { sessionStorage.setItem(OPEN_KEY, JSON.stringify(a)); } catch (e) {} }
  function record(it) {
    if (autoFlag) return;
    var id = it.getAttribute('data-v3id');
    var a = readOpen();
    var at = a.indexOf(id);
    if (isOpen(it)) { if (at < 0) a.push(id); } else if (at >= 0) a.splice(at, 1);
    writeOpen(a);
  }
  function setOpen(it, open) {
    if (isNight(it) || isOpen(it) === open) return;
    if (isSuggest(it)) {
      var h = $(':scope > .tl-header', it);
      if (h) h.click();               // 既有的 initSuggest 會切換 is-collapsed
    } else {
      it.classList.toggle('v3-closed', !open);
    }
    record(it);
  }

  /* ---------- 3.2.1 收合 ---------- */
  safe('collapse', function () {
    var saved = readOpen();
    sections.forEach(function (sec) {
      var n = dayNumOf(sec);
      $$('.timeline-item', sec).forEach(function (it, i) {
        it.setAttribute('data-v3id', n + '-' + i);
        items.push(it);
        if (isNight(it)) return;
        var open = saved.indexOf(n + '-' + i) >= 0;
        if (isSuggest(it)) { if (open) { autoFlag = true; var h = $(':scope > .tl-header', it); if (h) h.click(); autoFlag = false; } }
        else if (!open) it.classList.add('v3-closed');
        var hd = $(':scope > .tl-header', it);
        if (hd && !isNight(it)) hd.setAttribute('aria-expanded', String(isOpen(it)));
      });
    });

    main.addEventListener('click', function (e) {
      var t = e.target;
      if (!(t instanceof Element)) return;
      var hd = t.closest('.timeline-item > .tl-header');
      if (!hd || t.closest('a, button, label, input, select')) return;
      var it = hd.parentNode;
      if (isNight(it)) return;
      if (isSuggest(it)) { record(it); hd.setAttribute('aria-expanded', String(isOpen(it))); return; }   // 切換由既有程式做
      var open = !isOpen(it);
      it.classList.toggle('v3-closed', !open);
      hd.setAttribute('aria-expanded', String(open));
      record(it);
      if (!open) {
        var top = hd.getBoundingClientRect().top;
        if (top < navH() + 4) jump(top + window.scrollY - navH() - 8);   // 標題已捲出畫面，捲回來
      }
    });
    $$('.timeline-item:not(.is-night) > .tl-header').forEach(function (hd) { hd.setAttribute('role', 'button'); hd.tabIndex = 0; });
    main.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target;
      if (t instanceof Element && t.matches('.timeline-item > .tl-header')) { e.preventDefault(); t.click(); }
    });
  });

  /* ---------- 3.2.2 摘要列 ---------- */
  var BOOKED = /已預約|已訂位|已訂：|已訂（|已買/;
  safe('facts', function () {
    items.forEach(function (it) {
      var f = { booked: BOOKED.test(it.textContent), warn: '', pin: '', pinLabel: '' };
      var wb = $('.tip.warn b', it);
      if (wb) f.warn = wb.textContent.trim();
      var ml = $(':scope > .map-link', it);
      if (ml) { f.pin = ml.getAttribute('href') || ''; f.pinLabel = ml.textContent.replace(/\s+/g, ' ').trim(); }
      facts.set(it, f);
    });
    $$('.plans').forEach(function (box) {
      if ($$('.plan', box).length <= 1) box.classList.add('v3-one');
    });
  });

  function mtabText(it) {
    var m = $('.mtabs', it);
    if (!m) return '';
    var inputs = $$(':scope > input', m);
    var at = -1;
    inputs.forEach(function (inp, i) { if (inp.checked) at = i; });
    if (at < 0) return '';
    var label = $('label[for="' + inputs[at].id + '"]', m);
    var name = '';
    if (label) Array.prototype.forEach.call(label.childNodes, function (n) { if (n.nodeType === 3) name += n.textContent; });
    name = name.trim();
    var panel = $$(':scope > .mtab-panel', m)[at];
    var dots = panel ? $$('.plan-dot', panel) : [];
    var cur = panel ? $('.plan-dot.active', panel) : null;
    return name + (dots.length > 1 && cur ? '・' + cur.textContent.trim() : '');
  }

  function renderSum(it) {
    var f = facts && facts.get(it);
    if (!f) return;
    var st = status.get(it);
    var sum = $(':scope > .v3-sum', it);
    var frag = document.createDocumentFragment();
    var any = false;
    if (st) { frag.appendChild(mk('span', 'v3-pill v3-pill-st v3-pill-' + st.kind, st.text)); any = true; }
    if (f.booked) { frag.appendChild(mk('span', 'v3-pill v3-pill-info v3-pill-book', '✓ 已訂')); any = true; }
    if (f.warn) { frag.appendChild(mk('span', 'v3-pill v3-pill-info v3-pill-warn', '⚠️ ' + f.warn)); any = true; }
    var mt = mtabText(it);
    if (mt) { frag.appendChild(mk('span', 'v3-pill v3-pill-info v3-pill-plan', mt)); any = true; }
    else {
      var n = $$('.plan', it).length;
      if (n > 1) {
        var chip = $('.tl-plan', it);
        var cur = chip ? chip.textContent.trim() : ($('.plan-dot.active', it) || {}).textContent;
        frag.appendChild(mk('span', 'v3-pill v3-pill-info v3-pill-plan', n + ' 個方案・目前 ' + (cur || 'A')));
        any = true;
      }
    }
    if (f.pin) {
      var a = mk('a', 'v3-pin', '📍');
      a.href = f.pin; a.target = '_blank'; a.rel = 'noopener';
      a.setAttribute('aria-label', '地圖：' + (f.pinLabel || '開啟'));
      frag.appendChild(a); any = true;
    }
    if (!any) { if (sum) sum.parentNode.removeChild(sum); it.classList.remove('v3-pinhd'); return; }
    if (!sum) {
      sum = mk('div', 'v3-sum');
      var hd = $(':scope > .tl-header', it);
      if (!hd) return;
      hd.parentNode.insertBefore(sum, hd.nextSibling);
    }
    sum.textContent = '';
    sum.appendChild(frag);
    var onlyPin = sum.children.length === 1 && sum.firstChild.className === 'v3-pin';
    sum.classList.toggle('v3-sum-pin', onlyPin);
    it.classList.toggle('v3-pinhd', onlyPin);
    sum.classList.toggle('v3-has-st', !!st);
  }
  function renderAll() { items.forEach(function (it) { safe('sum', function () { renderSum(it); }); }); }

  /* ---------- 3.2.7 記住方案、表格當選擇器 ---------- */
  var planKey = function (it, box) { return it.getAttribute('data-v3id') + '.' + $$('[data-plans]', it).indexOf(box); };

  function persist(it) {
    var plans = V3.store.get('plans', {}), tabs = V3.store.get('mtab', {});
    $$('[data-plans]', it).forEach(function (box) {
      var k = planKey(it, box), dots = $$('.plan-dot', box), at = 0;
      dots.forEach(function (d, i) { if (d.classList.contains('active')) at = i; });
      if (at > 0) plans[k] = at; else delete plans[k];
    });
    $$('.mtabs', it).forEach(function (m, j) {
      var chk = $(':scope > input:checked', m), first = $(':scope > input', m);
      var k = it.getAttribute('data-v3id') + '.' + j;
      if (chk && chk !== first) tabs[k] = chk.id; else delete tabs[k];
    });
    V3.store.set('plans', plans);
    V3.store.set('mtab', tabs);
  }

  function markRows(it) {
    $$('table.rb.v3-rb-sel', it).forEach(function (tb) {
      var c = tb.closest('.mtab-panel') || it;
      var dots = $$('.plan-dot', c), at = -1;
      dots.forEach(function (d, i) { if (d.classList.contains('active')) at = i; });
      $$('tbody tr:not(.rb-sec)', tb).forEach(function (tr, i) { tr.classList.toggle('v3-rb-cur', i === at); });
    });
  }

  safe('plan-memory', function () {
    var plans = V3.store.get('plans', {}), tabs = V3.store.get('mtab', {});
    items.forEach(function (it) {
      $$('.mtabs', it).forEach(function (m, j) {
        var id = tabs[it.getAttribute('data-v3id') + '.' + j];
        var inp = id && document.getElementById(id);
        if (inp && !inp.checked && m.contains(inp)) inp.click();
      });
      $$('[data-plans]', it).forEach(function (box) {
        var at = plans[planKey(it, box)];
        if (!at) return;
        var d = $('.plan-dot[data-i="' + at + '"]', box);
        if (d) d.click();
      });
    });
  });

  safe('row-select', function () {
    items.forEach(function (it) {
      $$('.route-board table.rb', it).forEach(function (tb) {
        var c = tb.closest('.mtab-panel') || it;
        var dots = $$('.plan-dot', c);
        var rows = $$('tbody tr', tb).filter(function (tr) { return !tr.classList.contains('rb-sec'); });
        if (!rows.length || rows.length !== dots.length) return;
        tb.classList.add('v3-rb-sel');
        var pb = $('[data-plans]', c);
        if (pb) pb.classList.add('v3-sel');
        rows.forEach(function (tr, i) {
          tr.tabIndex = 0;
          tr.setAttribute('role', 'button');
          function pick() { var d = $('.plan-dot[data-i="' + i + '"]', c); if (d) d.click(); }
          tr.addEventListener('click', function (e) { if (!e.target.closest('a')) pick(); });
          tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
        });
      });
      markRows(it);
    });
  });

  /* 方案、分頁、表格列變動後：重讀摘要、存方案、更新目前列 */
  safe('plan-events', function () {
    function after(e) {
      var t = e.target;
      if (!(t instanceof Element)) return;
      var it = t.closest('.timeline-item');
      if (!it) return;
      setTimeout(function () {
        safe('refresh', function () { renderSum(it); persist(it); markRows(it); });
      }, 0);
    }
    ['click', 'touchend', 'mouseup', 'change'].forEach(function (ev) { main.addEventListener(ev, after); });
  });
  safe('initial-sum', renderAll);

  /* ---------- 3.2.5 睡前確認 ---------- */
  var nightPills = [];
  safe('night', function () {
    sections.forEach(function (sec) {
      var it = $('.timeline-item.is-night', sec);
      if (!it) return;
      var n = dayNumOf(sec);
      var lis = $$('.tl-detail li', it);
      if (!lis.length) return;
      var pill = mk('button', 'v3-night-pill');
      pill.type = 'button';
      function sync() {
        var left = lis.filter(function (li) { return !li.classList.contains('v3-done'); }).length;
        pill.textContent = left ? '🌙 睡前 ' + left + ' 件事' : '🌙 睡前確認完成';
        pill.classList.toggle('is-done', !left);
      }
      lis.forEach(function (li, i) {
        var key = 'night.' + n + '.' + i;
        var b = mk('button', 'v3-chk');
        b.type = 'button';
        b.setAttribute('role', 'checkbox');
        b.setAttribute('aria-label', '已確認：' + li.textContent.replace(/\s+/g, ' ').trim().slice(0, 30));
        function paint(on) {
          b.setAttribute('aria-checked', String(on));
          li.classList.toggle('v3-done', on);
        }
        paint(!!V3.store.get(key, false));
        function toggle() {
          var on = b.getAttribute('aria-checked') !== 'true';
          paint(on);
          V3.store.set(key, on);
          sync();
        }
        b.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
        li.addEventListener('click', function (e) { if (!e.target.closest('a, button')) toggle(); });
        li.insertBefore(b, li.firstChild);
      });
      sync();
      pill.addEventListener('click', function () {
        jump(it.getBoundingClientRect().top + window.scrollY - navH() - 12, true);
      });
      var tl = $('.timeline', sec);
      if (tl) tl.parentNode.insertBefore(pill, tl);
      nightPills.push(pill);
    });
  });

  /* ---------- 3.2.6 現在／下一個 ---------- */
  var lastNow = null, lastNext = null, focusItem = null, todaySec = null;
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function updateNow() {
    var d = V3.now();
    var ds = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    var nowMin = d.getHours() * 60 + d.getMinutes();
    items.forEach(function (it) { it.classList.remove('v3-now', 'v3-next', 'v3-past'); status.delete(it); });
    var sec = $('.day-section[data-date="' + ds + '"]');
    var nowItem = null, nextItem = null, nowStart = null, nextStart = null;
    todaySec = sec;
    if (sec) {
      var list = $$('.timeline-item', sec).filter(function (it) { return getComputedStyle(it).display !== 'none'; });   // 不算沒選到的方案
      var night = list.filter(isNight)[0];
      var timed = list.map(function (it) {
        var t = $('.tl-time', it);
        var m = t && /^(\d{2}):(\d{2})$/.exec(t.textContent.trim());
        return { it: it, t: m ? (+m[1]) * 60 + (+m[2]) : null };
      }).filter(function (x) { return x.t != null; });
      var j = 0;
      while (j < timed.length && timed[j].t <= nowMin) j++;
      var nextX = null;
      if (nowMin >= 21 * 60 && night) {
        nowItem = night;
        timed.forEach(function (x) { x.it.classList.add('v3-past'); });
      } else {
        if (j > 0) nowItem = timed[j - 1].it;
        for (var i = 0; i < j - 1; i++) timed[i].it.classList.add('v3-past');
        nextX = j < timed.length ? timed[j] : null;
      }
      if (nowItem && nowItem !== night && j > 0) nowStart = timed[j - 1].t;
      if (nextX) { nextItem = nextX.it; nextStart = nextX.t; }
      if (nowItem) { nowItem.classList.add('v3-now'); status.set(nowItem, { kind: 'now', text: '現在' }); }
      if (nextX) {
        var diff = nextX.t - nowMin;
        var txt = diff < 60 ? '還有 ' + diff + ' 分' : '還有 ' + Math.floor(diff / 60) + ' 小時' + (diff % 60 ? ' ' + (diff % 60) + ' 分' : '');
        nextX.it.classList.add('v3-next');
        status.set(nextX.it, { kind: 'next', text: txt });
      }
    }
    var nightItem = sec && $('.timeline-item.is-night', sec);
    var nowOpens = !!nowItem && (nowItem === nightItem ||
      (!$('.mtabs', nowItem) && $$('.plan', nowItem).length <= 1 && nowStart != null && nowMin - nowStart <= 90));
    var nextOpens = !!nextItem && !nextItem.classList.contains('is-move') && nextStart - nowMin <= 30;
    function autoOpen(it) {
      if (!it || isOpen(it)) return;
      autoFlag = true; setOpen(it, true);
      var h = $(':scope > .tl-header', it);
      if (h) h.setAttribute('aria-expanded', 'true');
      autoFlag = false;
    }
    if (nowOpens && nowItem !== lastNow) autoOpen(nowItem);
    if (nextOpens && nextItem !== lastNext) autoOpen(nextItem);
    focusItem = nextItem || nowItem;
    if (nowOpens && !nextOpens) focusItem = nowItem;
    lastNext = nextItem;
    lastNow = nowItem;
    renderAll();
  }
  safe('now', function () {
    updateNow();
    setInterval(function () { safe('tick', updateNow); }, 60000);
    $$('.day-pick').forEach(function (b) { b.addEventListener('change', function () { safe('pick', updateNow); }); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) safe('vis', updateNow); });
  });

  /* ---------- 3.1 外框：日期列文字、前後一天、工具 ---------- */
  safe('nav-text', function () {
    $$('button small', nav).forEach(function (s) { s.textContent = s.textContent.replace(/\s*[（(]\s*(.)\s*[）)]/, ' $1'); });
  });

  safe('daynav', function () {
    sections.forEach(function (sec) {
      var n = dayNumOf(sec);
      var box = $('.container', sec);
      if (!box) return;
      var row = mk('div', 'v3-daynav');
      if (n > 1) {
        var p = mk('button', 'v3-dn v3-dn-prev', '← 前一天');
        p.type = 'button';
        p.addEventListener('click', function () { window.showDay(n - 1); });
        row.appendChild(p);
      }
      if (n < TOTAL) {
        var q = mk('button', 'v3-dn v3-dn-next', '後一天 →');
        q.type = 'button';
        q.addEventListener('click', function () { window.showDay(n + 1); });
        row.appendChild(q);
      }
      box.appendChild(row);
    });
  });

  function currentSection() { return $('.day-section.active') || sections[0]; }

  safe('tools', function () {
    V3.addTool({
      icon: '↕️', label: '全部展開／全部收合（今天）', order: 10,
      onClick: function () {
        var sec = currentSection();
        var list = $$('.timeline-item', sec).filter(function (it) { return !isNight(it); });
        var anyClosed = list.some(function (it) { return !isOpen(it); });
        list.forEach(function (it) { setOpen(it, anyClosed); var h = $(':scope > .tl-header', it); if (h) h.setAttribute('aria-expanded', String(anyClosed)); });
        V3.toast(anyClosed ? '已全部展開' : '已全部收合');
        jump(sec.getBoundingClientRect().top + window.scrollY - navH() - 8);
      }
    });
    var legend = null;
    V3.addTool({
      icon: '🏷️', label: '標籤說明', order: 20,
      onClick: function () {
        if (!legend) {
          var box = mk('div', 'v3-leg');
          function row(demo, text) {
            var r = mk('div', 'v3-leg-row'), d = mk('div', 'v3-leg-demo');
            d.appendChild(demo); r.appendChild(d); r.appendChild(mk('span', null, text)); box.appendChild(r);
          }
          row(mk('span', 'v3-leg-card v3-leg-main'), '必去：已訂或非去不可（左邊紅條）');
          row(mk('span', 'v3-leg-card v3-leg-flex'), '彈性：可換、看天氣或心情（黃底虛線）');
          row(mk('span', 'v3-leg-card v3-leg-move'), '交通：移動，不算在行程裡（細虛線列）');
          row(mk('span', 'v3-pill v3-pill-book', '✓ 已訂'), '已預約或已買票');
          row(mk('span', 'v3-pill v3-pill-warn', '⚠️ 注意'), '要小心的事');
          row(mk('span', 'v3-pill v3-pill-plan', '3 個方案・目前 A'), '點開卡片可切換方案');
          row(mk('span', 'v3-pill v3-pill-now', '現在'), '旅途中：現在進行的行程');
          row(mk('span', 'v3-pill v3-pill-next', '還有 20 分'), '旅途中：下一個行程');
          legend = V3.sheet({ id: 'v3-legend', title: '標籤說明', body: box });
        }
        legend.open();
      }
    });
    ['jaToggle', 'copyDayBtn'].forEach(function (id) { var b = document.getElementById(id); if (b) V3.addToolNode(b); });
  });

  /* ---------- 3.1.2 航班列、3.1.8 換天落點 ---------- */
  function applyDayChrome(n) {
    root.className = root.className.replace(/\bv3-day-\d+\b/g, '').replace(/\s+/g, ' ').trim() + ' v3-day-' + n;
  }
  var touched = false;
  function focusNow() {
    var sec = currentSection();
    if (!focusItem || !todaySec || sec !== todaySec) return;
    jump(focusItem.getBoundingClientRect().top + window.scrollY - navH() - 8);
  }
  function setMapLink() {
    var a = $('.v3-tab a[href*="map/"]'), sec = currentSection();
    if (a && sec) a.setAttribute('href', a.getAttribute('href').split('?')[0].split('#')[0] + '?day=' + dayNumOf(sec));
  }
  /* 換天後回到頁面最上面：最上面是當天的插圖卡，接著日期列、當天內容（使用者 2026-12-16） */
  function land() {
    if (!currentSection()) return;
    jump(0);
  }
  safe('showDay', function () {
    var prev = window.showDay;
    if (typeof prev !== 'function') return;
    window.showDay = function (n, opts) {
      prev(n, opts);
      var sec = currentSection();
      if (sec) applyDayChrome(dayNumOf(sec));
      safe('now-day', updateNow);
      setMapLink();
      if (!(opts && opts.noScroll)) { land(); focusNow(); }
    };
    var sec0 = currentSection();
    if (sec0) applyDayChrome(dayNumOf(sec0));
    setMapLink();
  });

  /* 網址 #day-N：載入後落在日期列正下方（瀏覽器自己捲的位置會因版面改變而不準） */
  safe('landing', function () {
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) {
      window.addEventListener(ev, function () { touched = true; }, { passive: true, once: true });
    });
    var hash = /^#day-\d+$/.test(location.hash);
    function again() { if (touched) return; if (hash) land(); focusNow(); }
    if (!hash && !(todaySec && todaySec === currentSection())) return;
    again();
    window.addEventListener('load', function () { again(); setTimeout(again, 400); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(again, 50); });
  });

  /* 日期列高度改變後，讓既有程式重算 --nav-h */
  safe('resize', function () {
    window.dispatchEvent(new Event('resize'));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { window.dispatchEvent(new Event('resize')); });
  });
})();
