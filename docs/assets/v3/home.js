/* v3 首頁 */
(function () {
  if (!window.V3) return;
  var V3 = window.V3;
  var main = document.querySelector('main.home');
  if (!main) return;
  var WD = '日一二三四五六';
  var LAST = 11;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function dayDate(n) { return new Date(2027, 0, 6 + n); }
  function md(d) { return (d.getMonth() + 1) + '/' + d.getDate(); }

  var day = 0;
  try { day = V3.dayIndex(); } catch (e) {}

  /* 住宿資料 */
  var cards = [].slice.call(document.querySelectorAll('.stays .card'));
  var stays = cards.map(function (c) {
    var w = (c.querySelector('.stay-when') || {}).textContent || '';
    var m = w.match(/(\d+)\/(\d+)[^～]*～(\d+)\/(\d+)/);
    var h2 = c.querySelector('h2');
    var addr = '';
    [].forEach.call(c.querySelectorAll('dt'), function (dt) {
      if (/地址/.test(dt.textContent) && dt.nextElementSibling) addr = dt.nextElementSibling.textContent.trim();
    });
    return {
      card: c, name: h2 ? h2.textContent.trim() : '', addr: addr,
      from: m ? +m[1] * 100 + +m[2] : 0, to: m ? +m[3] * 100 + +m[4] : 0
    };
  });
  function tonightStay(n) {
    var d = dayDate(n), k = (d.getMonth() + 1) * 100 + d.getDate();
    for (var i = 0; i < stays.length; i++) if (stays[i].from <= k && k < stays[i].to) return stays[i];
    return null;
  }
  var tonight = day ? tonightStay(day) : null;

  /* 1. Hero */
  try {
    var svg = document.querySelector('.hero-art');
    if (svg) {
      svg.setAttribute('viewBox', '0 66 360 146');
      svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
      var cr = document.querySelector('#hk-frame rect');
      if (cr) { cr.setAttribute('x', '0'); cr.setAttribute('y', '0'); cr.setAttribute('width', '360'); cr.setAttribute('height', '220'); cr.setAttribute('rx', '0'); }
    }
    var sub = document.querySelector('.hero-sub');
    if (sub) {
      var br = sub.querySelector('br');
      if (br) {
        var span = el('span', 'v3-sub2');
        var nx = br.nextSibling;
        while (nx) { var t = nx.nextSibling; span.appendChild(nx); nx = t; }
        sub.appendChild(span);
        br.style.display = 'none';
      }
    }
  } catch (e) {}

  /* 標題收起 */
  try {
    [].forEach.call(main.children, function (n) {
      if (n.tagName === 'H2' && n.classList.contains('sec') && n.id !== 'stay') n.classList.add('v3-h-hide');
    });
  } catch (e) {}

  /* 2. 「現在」卡 */
  try {
    var count = document.getElementById('count');
    var go = document.getElementById('countGo');
    var after = !day && V3.now().getTime() >= new Date(2027, 0, 18).getTime();
    if (day) {
      count.classList.add('v3-trip');
      var d = dayDate(day);
      var box = el('div', 'v3-trip-box');
      box.appendChild(el('h2', 'v3-trip-day', 'Day ' + day + '・' + md(d) + '（' + WD.charAt(d.getDay()) + '）'));
      var tn = el('p', 'v3-tonight');
      if (tonight) {
        tn.appendChild(el('small', null, '今晚住'));
        tn.appendChild(el('b', null, tonight.name));
        tn.appendChild(document.createElement('br'));
        tn.appendChild(document.createTextNode(tonight.addr.replace(/^〒\S+\s*/, '')));
      } else {
        tn.textContent = day === LAST ? '今天搭機回台灣，平安到家。' : '今晚的住宿請看下方住宿。';
      }
      box.appendChild(tn);
      count.insertBefore(box, count.firstChild);
      if (go) {
        var apply = function () {
          if (go.hidden) go.hidden = false;
          var h = 'final/index.html#day-' + day;
          if (go.getAttribute('href') !== h) go.setAttribute('href', h);
          if (go.textContent !== '看今天的行程 →') go.textContent = '看今天的行程 →';
        };
        apply();
        new MutationObserver(apply).observe(go, { attributes: true, childList: true, characterData: true, subtree: true });
        count.appendChild(go);
      }
    } else if (after) {
      count.classList.add('v3-after');
    } else {
      count.classList.add('v3-before');
      var p = el('a', 'v3-primary', '✅ 行前清單');
      p.href = 'checklist/index.html';
      count.appendChild(p);
    }
  } catch (e) {}

  /* 4. 航班 */
  try {
    var fl = document.querySelector('.flights');
    if (fl) {
      var parts = [];
      [['is-out', '去'], ['is-back', '回']].forEach(function (k) {
        var f = fl.querySelector('.' + k[0]);
        if (!f) return;
        var dt = ((f.querySelector('.flight-who b') || {}).textContent || '').match(/\d+\/\d+/);
        var code = (f.querySelector('.flight-who').textContent.match(/[A-Z]{2}\d+/) || [''])[0];
        var tm = (f.querySelector('.flight-line b') || {}).textContent || '';
        parts.push(k[1] + ' ' + (dt ? dt[0] : '') + ' ' + tm);  /* 班號在展開後的卡片上，摘要保持一行 */
      });
      var sum = el('button', 'v3-fl-sum');
      sum.type = 'button';
      var lab = el('span', null, '✈️ ' + parts.join('｜'));
      sum.appendChild(lab);
      fl.parentNode.insertBefore(sum, fl);
      var set = function (open) {
        fl.classList.toggle('v3-closed', !open);
        sum.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      set(false);
      sum.addEventListener('click', function () { set(fl.classList.contains('v3-closed')); });
      if (day === 1 || day === LAST) {
        set(true);
        main.classList.add('v3-fl-first');
        var rel = fl.querySelector(day === 1 ? '.is-out' : '.is-back');
        if (rel) rel.classList.add('v3-first');
      }
    }
  } catch (e) {}

  /* 5. 住宿 */
  stays.forEach(function (s) {
    try {
      var c = s.card;
      c.classList.add('v3-closed');
      var h2 = c.querySelector('h2');
      var url = 'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent((s.name + ' ' + s.addr.replace(/^〒\S+\s*/, '')).trim());

      var setOpen = function (open) {
        c.classList.toggle('v3-open', open);
        c.classList.toggle('v3-closed', !open);
        if (h2) h2.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      var addr = el('p', 'v3-addr', s.addr);
      var acts = el('div', 'v3-acts');
      var map = el('a', 'v3-map', '📍 地圖');
      map.href = url; map.target = '_blank'; map.rel = 'noopener';
      acts.appendChild(map);
      if (/沒有電梯/.test(c.textContent)) acts.appendChild(el('span', 'v3-warnpill', '⚠️ 注意：沒有電梯、沒有櫃檯'));
      if (h2) { c.insertBefore(addr, h2.nextSibling); c.insertBefore(acts, addr.nextSibling); }
      else { c.insertBefore(acts, c.firstChild); }

      if (h2) {
        h2.setAttribute('role', 'button');
        h2.tabIndex = 0;
        h2.addEventListener('click', function () { setOpen(!c.classList.contains('v3-open')); });
        h2.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(!c.classList.contains('v3-open')); }
        });
      }
      if (c.classList.contains('is-link')) {
        c.addEventListener('click', function (e) {
          if (!e.target.closest('.stay-go') && !e.target.closest('.v3-map')) e.preventDefault();
        });
        var sg = c.querySelector('.stay-go');
        if (sg) {
          sg.setAttribute('role', 'link');
          sg.tabIndex = 0;
          sg.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { e.preventDefault(); location.href = c.getAttribute('href'); }
          });
        }
      }
      setOpen(false);
      if (tonight === s) {
        setOpen(true);
        c.classList.add('v3-tonight-card');
        var when = c.querySelector('.stay-when');
        if (when) when.parentNode.insertBefore(el('span', 'v3-badge', '今晚住這'), when.nextSibling);
      }
    } catch (e) {}
  });

  /* 6. 安裝鈕：CSS order 已移到最下面 */
})();
