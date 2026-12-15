/* v3 pages.js：清單、預算、住宿（在頁面原本的程式之後執行） */
(function () {
  if (!window.V3) return;
  var V3 = window.V3;
  var root = document.documentElement;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function aria(b, v) { b.setAttribute('aria-expanded', v ? 'true' : 'false'); }
  function title(text, sub) {
    var h = el('h1', 'v3-title', text);
    if (sub) h.appendChild(el('small', null, sub));
    return h;
  }

  /* ================= 清單 ================= */
  function checklist() {
    var groups = $('#groups');
    var summary = $('.summary');
    if (!groups || !summary) return;
    var ACT = { when: 1, must: 1, need: 1 };
    var mode = V3.store.get('chk.mode', 'todo') === 'all' ? 'all' : 'todo';
    var openMap = V3.store.get('chk.open', null) || { book: true };

    /* 標記可行動的項目（tag 取自 .tagline 的 class） */
    $$('.item', groups).forEach(function (it) {
      try {
        var tg = $('.tagline', it);
        var act = false;
        if (tg) Object.keys(ACT).forEach(function (k) { if (tg.classList.contains(k)) act = true; });
        /* 標題已寫「已訂／已買」的項目不用再行動：不算待辦，只在「全部」看得到 */
        var ttl = ($('.t', it) || it).textContent || '';
        if (act && /已訂|已買|已預約/.test(ttl)) {
          act = false; it.classList.add('v3-booked');
          if (tg) tg.parentNode.appendChild(el('span', 'v3-pill', '✓ 已訂'));
        }
        if (act) it.classList.add('v3-act');
        var d = $('.d', it);
        if (d) {
          var b = el('button', 'v3-more', '⌄');
          b.type = 'button';
          b.setAttribute('aria-label', '看說明');
          aria(b, false);
          b.addEventListener('click', function () {
            var o = !it.classList.contains('v3-open');
            it.classList.toggle('v3-open', o);
            aria(b, o);
          });
          it.appendChild(b);
        }
      } catch (e) {}
    });

    /* 摘要列 */
    var line = el('div', 'v3-sumline');
    var txt = el('div', 'v3-sumtxt');
    var seg = el('div', 'v3-seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', '篩選');
    var bTodo = el('button', null, '待辦'), bAll = el('button', null, '全部');
    bTodo.type = bAll.type = 'button';
    seg.appendChild(bTodo); seg.appendChild(bAll);
    line.appendChild(txt); line.appendChild(seg);
    summary.insertBefore(line, summary.firstChild);

    var done = el('div', 'v3-done', '🎉 都完成了');
    done.appendChild(el('small', null, '必辦、必帶和有時限的項目都勾完了'));
    groups.parentNode.insertBefore(done, groups);

    function update() {
      try {
        var todo = $$('.item.v3-act:not(.checked)', groups);
        var when = todo.filter(function (it) { var t = $('.tagline', it); return t && t.classList.contains('when'); }).length;
        txt.textContent = '';
        txt.appendChild(document.createTextNode('待辦 ' + todo.length + ' 項・有時限 ' + when + ' 項'));
        var c = $('#count');
        if (c && c.textContent) txt.appendChild(el('small', null, '全部完成 ' + c.textContent.replace(/[（）]/g, '')));
        $$('.panel', groups).forEach(function (p) {
          var n = $$('.item.v3-act:not(.checked)', p).length;
          p.classList.toggle('v3-empty', !n && !$('.item.v3-grace', p));
          var vm = $('.v3-meta', p);
          if (vm) vm.textContent = '待辦 ' + n;
        });
        done.classList.toggle('is-on', todo.length === 0);
      } catch (e) {}
    }
    function setFolds() {
      $$('.panel', groups).forEach(function (p, i) {
        var id = p.id || '';
        var key = groupKey(p, i);
        p.classList.toggle('v3-fold', !openMap[key]);
        var h = $('.panel-head', p);
        if (h) h.setAttribute('aria-expanded', openMap[key] ? 'true' : 'false');
      });
    }
    function groupKey(p, i) {
      var m = $('.meta', p);
      var id = m && m.id ? m.id.replace(/^meta-/, '') : String(i);
      return id;
    }
    function setMode(m) {
      mode = m;
      root.classList.toggle('v3-todo', m === 'todo');
      aria(bTodo, false); aria(bAll, false);
      bTodo.setAttribute('aria-pressed', m === 'todo' ? 'true' : 'false');
      bAll.setAttribute('aria-pressed', m === 'all' ? 'true' : 'false');
      V3.store.set('chk.mode', m);
    }
    bTodo.addEventListener('click', function () { setMode('todo'); });
    bAll.addEventListener('click', function () { setMode('all'); });

    /* 群組收合 */
    $$('.panel', groups).forEach(function (p, i) {
      var h = $('.panel-head', p);
      if (!h) return;
      var om = $('.meta', p);
      if (om) om.parentNode.insertBefore(el('span', 'v3-meta'), om.nextSibling);
      h.appendChild(el('span', 'v3-car', '▾'));
      h.setAttribute('role', 'button');
      h.tabIndex = 0;
      function tog() {
        if (mode === 'todo') return;
        var k = groupKey(p, i);
        openMap[k] = !openMap[k];
        p.classList.toggle('v3-fold', !openMap[k]);
        aria(h, openMap[k]);
        V3.store.set('chk.open', openMap);
      }
      h.addEventListener('click', tog);
      h.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
    });

    setFolds();
    setMode(mode);
    update();

    /* uncheckAll() 不會觸發 change：看 #count 與各項 class */
    try {
      var mo = new MutationObserver(update);
      var c = $('#count');
      if (c) mo.observe(c, { childList: true, characterData: true, subtree: true });
      mo.observe(groups, { attributes: true, attributeFilter: ['class'], subtree: true });
    } catch (e) {}
    /* 待辦模式勾選後，列留 4 秒（淡化、刪除線）再隱藏；期間取消勾選就留著 */
    var graceT = {};
    groups.addEventListener('change', function (e) {
      try {
        var cb = e.target, it = cb && cb.closest ? cb.closest('.item') : null;
        if (it && it.classList.contains('v3-act')) {
          var id = it.id;
          clearTimeout(graceT[id]);
          if (cb.checked) {
            if (mode === 'todo') {
              it.classList.add('v3-grace');
              V3.toast('已完成。點「全部」可以取消勾選');
              graceT[id] = setTimeout(function () { it.classList.remove('v3-grace'); update(); }, 4000);
            }
          } else it.classList.remove('v3-grace');
        }
      } catch (er) {}
      update();
    });

    var pr = V3.addTool({ label: '列印', icon: '🖨️', order: 10, onClick: function () { window.print(); } });
    V3.addTool({ label: '全部取消勾選', icon: '↺', order: 20, onClick: function () {
      if (window.uncheckAll) window.uncheckAll();
      update();
    } });
  }

  /* ================= 預算 ================= */
  function budget() {
    var container = $('main .container');
    var tc = $('.total-card');
    var shared = $('#sharedBody');
    if (!container || !tc || !shared) return;

    container.insertBefore(title('💴 預算追蹤', '2027 年 1 月 7 日～17 日｜每人'), container.firstChild);

    /* 總計條：點整列展開明細與匯率 */
    try {
      var row = $('.total-row', tc);
      row.setAttribute('role', 'button');
      row.tabIndex = 0;
      row.setAttribute('aria-label', '整趟總計，點一下看明細與匯率');
      aria(row, false);
      var t = function () {
        var o = !tc.classList.contains('v3-open');
        tc.classList.toggle('v3-open', o);
        aria(row, o);
      };
      row.addEventListener('click', t);
      row.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t(); } });
    } catch (e) {}

    /* 共同支出收合區 */
    try {
      var head = shared.parentNode.previousElementSibling;
      while (head && !/section-title/.test(head.className)) head = head.previousElementSibling;
      if (head) {
        head.classList.add('v3-fold-head', 'v3-closed');
        head.setAttribute('role', 'button');
        head.tabIndex = 0;
        var sub = el('span', 'v3-sub');
        head.appendChild(sub);
        head.appendChild(el('span', 'v3-car', '▾'));
        var sumShared = function () {
          var s = 0;
          $$('input', shared).forEach(function (i) { var v = parseFloat(i.value); if (isFinite(v) && v > 0) s += v; });
          sub.textContent = '小計 ¥' + Math.round(s).toLocaleString('zh-TW');
        };
        var closed = V3.store.get('bud.sharedClosed', true);
        var apply = function () { head.classList.toggle('v3-closed', closed); aria(head, !closed); };
        apply(); sumShared();
        var tg = function () { closed = !closed; apply(); V3.store.set('bud.sharedClosed', closed); };
        head.addEventListener('click', tg);
        head.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tg(); } });
        shared.addEventListener('input', sumShared);
      }
    } catch (e) {}

    /* 旅程中：展開今天 */
    try {
      var n = V3.dayIndex();
      var p = n ? document.getElementById('panel-' + n) : null;
      if (p) {
        if (!p.classList.contains('open') && window.togglePanel) window.togglePanel(n);
        p.classList.add('v3-is-today');
        var h2 = $('.panel-head h2', p);
        if (h2) h2.insertBefore(el('span', 'v3-today', '今天'), h2.firstChild);
        setTimeout(function () { p.scrollIntoView({ block: 'start' }); }, 60);
      }
    } catch (e) {}

    V3.addTool({ label: '展開／收合每日明細', icon: '↕', order: 5, onClick: function () { if (window.toggleAll) window.toggleAll(); } });
    V3.addTool({ label: '複製明細', icon: '📋', order: 10, onClick: function () {
      if (window.copySummary) window.copySummary();
      setTimeout(function () {
        var b = $('#copyBtn');
        if (b && /已複製/.test(b.textContent)) V3.toast('已複製明細');
        else if (b && /失敗/.test(b.textContent)) V3.toast('複製失敗');
      }, 150);
    } });
    V3.addTool({ label: '清空重填', icon: '🗑️', order: 20, onClick: function () { if (window.resetAll) window.resetAll(); } });
  }

  /* ================= 住宿 ================= */
  function stay() {
    var main = $('main');
    var lead = $('.lead');
    var note = $('.note');
    if (!main || !lead) return;

    var help = el('div', 'v3-help');
    help.id = 'v3-help';
    var line = el('div', 'v3-line');
    line.appendChild(el('p', null, '照順序按「複製」，貼到 Visit Japan Web「日本的連絡處」。'));
    var hb = el('button', 'v3-helpbtn', '說明');
    hb.type = 'button';
    hb.setAttribute('aria-controls', 'v3-help');
    aria(hb, false);
    hb.addEventListener('click', function () {
      var o = !help.classList.contains('is-open');
      help.classList.toggle('is-open', o);
      aria(hb, o);
    });
    line.appendChild(hb);
    lead.parentNode.insertBefore(line, lead);
    line.parentNode.insertBefore(help, line.nextSibling);
    help.appendChild(lead);
    if (note) help.appendChild(note);

    /* 順序編號與已複製標記 */
    var KEY = 'v3.stay.copied';
    var copied = [];
    try { copied = JSON.parse(sessionStorage.getItem('2027-01:' + KEY) || '[]'); } catch (e) {}
    $$('.stay').forEach(function (sec, si) {
      var sid = sec.id || ('s' + si);
      $$('.row', sec).forEach(function (r, ri) {
        var btn = $('button.copy', r);
        var id = sid + ':' + ri;
        if (btn) {
          r.classList.add('v3-r');
          if (copied.indexOf(id) >= 0) r.classList.add('v3-copied');
          btn.addEventListener('click', function () {
            r.classList.add('v3-copied');
            if (copied.indexOf(id) < 0) {
              copied.push(id);
              try { sessionStorage.setItem('2027-01:' + KEY, JSON.stringify(copied)); } catch (e) {}
            }
          });
        } else if ($('.v.todo small', r)) {
          r.classList.add('v3-todo');
          var ib = el('button', 'v3-info', '說明');
          ib.type = 'button';
          aria(ib, false);
          ib.addEventListener('click', function () {
            var o = !r.classList.contains('v3-open');
            r.classList.toggle('v3-open', o);
            aria(ib, o);
          });
          r.appendChild(ib);
        }
      });
    });
  }

  function run(f) { try { f(); } catch (e) { if (window.console) console.error('v3 pages', e); } }
  if (V3.page === 'checklist') run(checklist);
  else if (V3.page === 'budget') run(budget);
  else if (V3.page === 'stay') run(stay);
})();
