/* v3 載入器：同步執行；任何錯誤都退回 v2 */
(function () {
  try {
    var root = document.documentElement;
    var m = (root.className || '').match(/\bv2-(home|final|map|checklist|budget|stay)\b/);
    if (!m) return;
    var page = m[1];
    var cs = document.currentScript;
    var base = cs && cs.src ? cs.src.replace(/[^\/]*$/, '') : null;
    if (!base) return;

    var q = (location.search.match(/[?&]ui=(v2|v3)\b/) || [])[1];
    if (q) { try { localStorage.setItem('ui', q); } catch (e) {} }
    var on = false;
    try { on = localStorage.getItem('ui') === 'v3'; } catch (e) {}
    /* 套用後把 ?ui= 從網址拿掉：否則重新整理又會被網址蓋回去，「回到舊版」就沒有用 */
    if (q) {
      try {
        var rest = location.search.replace(/([?&])ui=(v2|v3)(&|$)/, function (_, a, b, c) { return c ? a : ''; });
        history.replaceState(null, '', location.pathname + rest + location.hash);
      } catch (e) {}
    }

    window.tripUI = function (v) {
      try { localStorage.setItem('ui', v); } catch (e) {}
      location.reload();
    };

    if (on) {
      root.className += ' v3 v3-' + page;
      var pageCss = { home: 'home', final: 'itinerary', map: 'map' }[page] || 'pages';
      var pageJs = { home: 'home', final: 'itinerary', map: 'map' }[page] || 'pages';
      document.write(
        '<link rel="stylesheet" href="' + base + 'core.css">' +
        '<link rel="stylesheet" href="' + base + pageCss + '.css">' +
        '<script defer src="' + base + 'v3.js"><\/script>' +
        '<script defer src="' + base + pageJs + '.js"><\/script>' +
        /* 行程頁另外載入：每天的小插圖（scenes.js）與翻面天氣卡（daycard） */
        (page === 'final' ? '<link rel="stylesheet" href="' + base + 'daycard.css">' +
          '<script defer src="' + base + 'scenes.js"><\/script>' +
          '<script defer src="' + base + 'daycard.js"><\/script>' : '')
      );
      /* v3.js 沒載入成功（離線又沒快取到）：拿掉 v3 class，整頁退回 v2，才不會沒有選單 */
      window.addEventListener('load', function () {
        if (!window.V3) root.className = root.className.replace(/\s*\bv3(-\w+)?\b/g, '');
      });
    } else if (page === 'home') {
      document.addEventListener('DOMContentLoaded', function () {
        try {
          var hero = document.querySelector('.hero');
          if (!hero || document.querySelector('.v3-try')) return;
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'v3-try';
          b.textContent = '✨ 試試新版介面（v3）';
          b.style.cssText = 'display:block;box-sizing:border-box;margin:12px auto;padding:8px 22px;' +
            'min-height:48px;border:3px solid #3E3A39;border-radius:999px;background:#F6D27A;color:#3E3A39;' +
            'font:700 16px/1.3 inherit;font-family:inherit;text-align:center;cursor:pointer;box-shadow:0 4px 0 #3E3A39';
          b.addEventListener('click', function () { window.tripUI('v3'); });
          hero.parentNode.insertBefore(b, hero.nextSibling);
        } catch (e) {}
      });
    }
  } catch (e) {}
})();
