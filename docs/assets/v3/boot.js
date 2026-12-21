/* v3 載入器：同步執行；v3 是預設也是唯一的介面，任何錯誤都退回 v2 的樣子 */
(function () {
  try {
    var root = document.documentElement;
    var m = (root.className || '').match(/\bv2-(home|final|map|checklist|budget|stay)\b/);
    if (!m) return;
    var page = m[1];
    var cs = document.currentScript;
    var base = cs && cs.src ? cs.src.replace(/[^\/]*$/, '') : null;
    if (!base) return;

    /* v3 是唯一的介面：不再讀 ?ui= 和 localStorage.ui，也沒有切換按鈕。
       v2 的樣式和程式留著，因為 v3 疊在上面；v3 載入失敗時頁面會退回 v2 的樣子 */
    try { localStorage.removeItem('ui'); } catch (e) {}

    {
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
    }
  } catch (e) {}
})();
