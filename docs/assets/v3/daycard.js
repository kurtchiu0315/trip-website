/* v3 行程頁：每天一張 150px 翻面卡。前面小插圖，背面天氣（Open-Meteo）。 */
(function () {
  'use strict';
  var V3 = window.V3;
  if (!V3) return;
  var secs = Array.prototype.slice.call(document.querySelectorAll('.day-section'));
  if (!secs.length) return;
  var MOCK = /[?&]wxmock=1\b/.test(location.search);
  var KEY = MOCK ? 'wxmock' : 'wx';
  var STALE = 60 * 60 * 1000;
  var API = 'https://api.open-meteo.com/v1/forecast';
  var WD = ['日', '一', '二', '三', '四', '五', '六'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function utc(s) { var a = s.split('-'); return Date.UTC(+a[0], +a[1] - 1, +a[2]); }
  function addDay(s, n) { var d = new Date(utc(s) + n * 86400000); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function diffDays(s, today) { return Math.round((utc(s) - utc(today)) / 86400000); }
  function mk(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function safe(f) { try { return f(); } catch (e) { if (window.console) console.warn('[v3 daycard]', e); } }

  /* ---- 天氣代碼 ---- */
  function wmo(c) {
    if (c == null) return ['', ''];
    if (c === 0) return ['☀️', '晴'];
    if (c === 1) return ['🌤️', '晴時多雲'];
    if (c === 2) return ['⛅', '多雲'];
    if (c === 3) return ['☁️', '陰'];
    if (c === 45 || c === 48) return ['🌫️', '霧'];
    if (c >= 51 && c <= 57) return ['🌦️', '毛毛雨'];
    if (c >= 61 && c <= 67) return ['🌧️', '雨'];
    if (c >= 71 && c <= 77) return ['🌨️', '雪'];
    if (c >= 80 && c <= 82) return ['🌧️', '陣雨'];
    if (c === 85 || c === 86) return ['🌨️', '陣雪'];
    if (c >= 95) return ['⛈️', '雷雨'];
    return ['☁️', '陰'];
  }

  /* ---- 資料：每天的地點 ---- */
  var days = secs.map(function (s, i) {
    var places = (s.getAttribute('data-wx') || '').split(';').map(function (p) {
      var a = p.split('|');
      return a.length >= 3 && isFinite(+a[1]) && isFinite(+a[2]) ? { name: a[0], key: (+a[1]) + ',' + (+a[2]), lat: +a[1], lon: +a[2] } : null;
    }).filter(Boolean).slice(0, 3);
    return { sec: s, n: i + 1, date: s.getAttribute('data-date') || '', scene: s.getAttribute('data-scene') || '', places: places, card: null };
  });
  var tripDates = days.map(function (d) { return d.date; }).filter(Boolean);
  var inTrip = {};
  tripDates.forEach(function (d) { inTrip[d] = 1; });
  function allPlaces() {
    var seen = {}, out = [];
    days.forEach(function (d) { d.places.forEach(function (p) { if (!seen[p.key]) { seen[p.key] = 1; out.push(p); } }); });
    return out;
  }
  function today() { return ymd(V3.now()); }

  /* ---- 解析 Open-Meteo 回應 → 精簡快取 ---- */
  function parse(resp, places) {
    var arr = Array.isArray(resp) ? resp : [resp];
    var out = { fetchedAt: Date.now(), p: {} };
    places.forEach(function (pl, i) {
      var r = arr[i];
      if (!r || !r.hourly || !r.daily) return;
      var H = r.hourly, D = r.daily, hidx = {}, rec = { h: {}, d: {} };
      H.time.forEach(function (t, k) { hidx[t] = k; });
      function slot(date, s) {
        var end = hidx[s === 24 ? addDay(date, 1) + 'T00:00' : date + 'T' + pad(s) + ':00'];
        if (end == null) return null;
        var pp = null, sn = 0;
        for (var k = end - 5; k <= end; k++) {
          if (k < 0) continue;
          var v = H.precipitation_probability[k];
          if (v != null && (pp == null || v > pp)) pp = v;
          sn += H.snowfall[k] || 0;
        }
        var tmp = H.temperature_2m[end];
        return [H.weather_code[end], tmp == null ? null : Math.round(tmp), pp, Math.round(sn * 10) / 10];
      }
      D.time.forEach(function (date, k) {
        if (!inTrip[date]) return;
        rec.d[date] = [D.weather_code[k], D.temperature_2m_max[k], D.temperature_2m_min[k], D.precipitation_probability_max[k], D.snowfall_sum[k]];
        var sl = [6, 12, 18, 24].map(function (s) { return slot(date, s); });
        if (sl.some(Boolean)) rec.h[date] = sl;
      });
      out.p[pl.key] = rec;
    });
    return out;
  }

  /* ---- 測試用假資料（做成 API 回應的形狀） ---- */
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
  function mockResponse(places) {
    var start = today();
    return places.map(function (pl) {
      var H = { time: [], temperature_2m: [], precipitation_probability: [], snowfall: [], weather_code: [] };
      var D = { time: [], weather_code: [], temperature_2m_max: [], temperature_2m_min: [], precipitation_probability_max: [], snowfall_sum: [] };
      var lat = (36.5 - pl.lat) * 0.8;
      var codesDay = [0, 1, 3, 3, 71, 73, 75, 61, 63, 85, 2];
      for (var d = 0; d < 16; d++) {
        var date = addDay(start, d);
        var base = hash(pl.key + date);
        var dc = codesDay[Math.floor(base * codesDay.length)];
        var mean = 3 + lat + (hash(date) - .5) * 4;
        var tmax = -99, tmin = 99, pmax = 0, sn = 0;
        for (var h = 0; h < 24; h++) {
          var r = hash(pl.key + date + h);
          var code = r < .7 ? dc : codesDay[Math.floor(r * 11) % 11];
          var temp = Math.round((mean + 3.5 * Math.sin((h - 9) / 24 * 2 * Math.PI) + (r - .5) * 1.5) * 10) / 10;
          var snowy = code === 71 || code === 73 || code === 75 || code === 85;
          var wet = snowy || code === 61 || code === 63;
          var pp = wet ? 50 + Math.floor(r * 50) : Math.floor(r * 30);
          var s = snowy ? Math.round(r * 15) / 10 : 0;
          H.time.push(date + 'T' + pad(h) + ':00'); H.temperature_2m.push(temp); H.precipitation_probability.push(pp);
          H.snowfall.push(s); H.weather_code.push(code);
          tmax = Math.max(tmax, temp); tmin = Math.min(tmin, temp); pmax = Math.max(pmax, pp); sn += s;
        }
        D.time.push(date); D.weather_code.push(dc); D.temperature_2m_max.push(tmax); D.temperature_2m_min.push(tmin);
        D.precipitation_probability_max.push(pmax); D.snowfall_sum.push(Math.round(sn * 10) / 10);
      }
      return { latitude: pl.lat, longitude: pl.lon, hourly: H, daily: D };
    });
  }

  /* ---- 快取、抓取 ---- */
  var cache = V3.store.get(KEY, null);
  if (!cache || !cache.p) cache = null;
  var fetched = false;

  function hasFiniteNumbers(c) { return c && c.p; }
  function relevant() {
    var t = today();
    return days.some(function (d) { var k = diffDays(d.date, t); return d.date && k >= 0 && k <= 15 && d.places.length; });
  }
  function refresh() {
    if (fetched) return Promise.resolve();
    if (!relevant()) return Promise.resolve();
    if (cache && hasFiniteNumbers(cache) && Date.now() - cache.fetchedAt < STALE && !MOCK) return Promise.resolve();
    if (!MOCK && navigator.onLine === false) return Promise.resolve();
    fetched = true;
    var places = allPlaces();
    var job;
    if (MOCK) job = Promise.resolve(mockResponse(places));
    else {
      var ac = typeof AbortController === 'function' ? new AbortController() : null;
      var to = setTimeout(function () { if (ac) ac.abort(); }, 10000);
      var url = API + '?latitude=' + places.map(function (p) { return p.lat; }).join(',') +
        '&longitude=' + places.map(function (p) { return p.lon; }).join(',') +
        '&hourly=temperature_2m,precipitation_probability,snowfall,weather_code' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,snowfall_sum' +
        '&timezone=Asia%2FTokyo&forecast_days=16';
      job = fetch(url, { signal: ac ? ac.signal : undefined, credentials: 'omit', referrerPolicy: 'no-referrer' })
        .then(function (r) { clearTimeout(to); if (!r.ok) throw new Error(r.status); return r.json(); });
    }
    return job.then(function (resp) {
      var c = parse(resp, places);
      if (!Object.keys(c.p).length) return;
      cache = c;
      V3.store.set(KEY, c);
      renderAll();
    }).catch(function () { /* 離線或失敗：靜靜保留舊資料 */ });
  }

  /* ---- 每天的模式 ---- */
  function modeOf(d) {
    var k = diffDays(d.date, today());
    if (!d.date || isNaN(k)) return { m: 'none' };
    if (k < 0) return { m: 'none', past: true };
    if (!cache || !d.places.length) return { m: 'none' };
    var any = function (f) { return d.places.some(function (p) { var r = cache.p[p.key]; return r && f(r); }); };
    if (k <= 9 && any(function (r) { return r.h[d.date]; })) return { m: 'h' };
    if (k <= 15 && any(function (r) { return r.d[d.date]; })) return { m: 'd' };
    return { m: 'none' };
  }

  /* ---- 畫面 ---- */
  function frontLabel(d) {
    var a = d.date.split('-');
    var w = d.date ? WD[new Date(+a[0], +a[1] - 1, +a[2]).getDay()] : '';
    return 'Day ' + d.n + '・' + (+a[1]) + '/' + (+a[2]) + '（' + w + '）';
  }
  function buildCard(d) {
    var card = mk('div', 'v3-daycard');
    var inner = mk('div', 'v3-dc-in');
    var front = mk('div', 'v3-dc-face v3-dc-front');
    var svg = window.V3_SCENES && window.V3_SCENES[d.scene];
    if (svg) front.innerHTML = svg;
    else front.appendChild(mk('div', 'v3-dc-fb', frontLabel(d)));
    var s = front.querySelector('svg');
    if (s) { s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); }
    var back = mk('div', 'v3-dc-face v3-dc-back');
    inner.appendChild(front); inner.appendChild(back);
    card.appendChild(inner);
    d.front = front; d.back = back;
    var lab = (window.V3_SCENE_LABELS && window.V3_SCENE_LABELS[d.scene]) || frontLabel(d);
    d.label = lab;
    function toggle() { if (!card.classList.contains('is-static')) setFlip(d, !card.classList.contains('is-flip')); }
    card.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) return; toggle(); });
    card.addEventListener('keydown', function (e) {
      if (e.target !== card) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
    d.card = card;
    return card;
  }
  function setFlip(d, on) {
    d.card.classList.toggle('is-flip', on);
    d.card.setAttribute('aria-pressed', String(on));
  }

  function cellHour(sl) {
    var c = mk('div', 'v3-dc-c');
    if (!sl || sl[0] == null) { c.appendChild(mk('span', 'v3-dc-t', '–')); return c; }
    var w = wmo(sl[0]);
    var t = mk('span', 'v3-dc-t');
    var i = mk('i', null, w[0]); i.title = w[1]; i.setAttribute('role', 'img'); i.setAttribute('aria-label', w[1]);
    t.appendChild(i); t.appendChild(document.createTextNode(sl[1] == null ? '–' : sl[1] + '°'));
    c.appendChild(t);
    c.appendChild(mk('span', 'v3-dc-p', sl[3] > 0 ? '❄' + (sl[2] != null ? ' ' + sl[2] + '%' : '') : (sl[2] == null ? '' : sl[2] + '%')));
    if (sl[3] > 0) c.title = '降雪 ' + sl[3] + ' cm';
    return c;
  }
  function fmtTime(ms) { var t = new Date(ms); return (t.getMonth() + 1) + '/' + t.getDate() + ' ' + pad(t.getHours()) + ':' + pad(t.getMinutes()); }

  function renderBack(d, mode) {
    var b = d.back;
    b.textContent = '';
    var n = d.places.length;
    b.classList.remove('v3-n1', 'v3-n2', 'v3-n3');
    b.classList.add('v3-n' + n);
    if (mode === 'h') {
      var head = mk('div', 'v3-dc-head v3-dc-6');
      head.appendChild(mk('span', null, ''));
      ['06', '12', '18', '24'].forEach(function (s) { head.appendChild(mk('span', null, s)); });
      b.appendChild(head);
    }
    var rows = mk('div', 'v3-dc-rows');
    d.places.forEach(function (p) {
      var r = cache.p[p.key] || { h: {}, d: {} };
      var row = mk('div', 'v3-dc-row ' + (mode === 'h' ? 'v3-dc-6' : 'v3-dc-d'));
      var nm = mk('div', 'v3-dc-pl', p.name); nm.title = p.name;
      row.appendChild(nm);
      if (mode === 'h') {
        var sl = r.h[d.date] || [];
        for (var i = 0; i < 4; i++) row.appendChild(cellHour(sl[i]));
      } else {
        var v = r.d[d.date];
        if (!v) { var c0 = mk('div', 'v3-dc-c'); c0.style.gridColumn = '2 / -1'; c0.appendChild(mk('span', 'v3-dc-t', '–')); row.appendChild(c0); }
        else {
          var w = wmo(v[0]);
          var ic = mk('div', 'v3-dc-c v3-dc-i', w[0]); ic.title = w[1]; ic.setAttribute('role', 'img'); ic.setAttribute('aria-label', w[1]);
          row.appendChild(ic);
          var tc = mk('div', 'v3-dc-c'); tc.appendChild(mk('span', 'v3-dc-t', Math.round(v[1]) + '° / ' + Math.round(v[2]) + '°'));
          row.appendChild(tc);
          var pc = mk('div', 'v3-dc-c'); pc.appendChild(mk('span', 'v3-dc-p', v[3] == null ? '' : v[3] + '%'));
          row.appendChild(pc);
          var sc = mk('div', 'v3-dc-c'); sc.appendChild(mk('span', 'v3-dc-p', v[4] > 0 ? '❄' + Math.round(v[4] * 10) / 10 + 'cm' : ''));
          row.appendChild(sc);
        }
      }
      rows.appendChild(row);
    });
    b.appendChild(rows);
    var foot = mk('div', 'v3-dc-foot', '更新於 ' + fmtTime(cache.fetchedAt) + '・資料：');
    var a = mk('a', null, 'Open-Meteo');
    a.href = 'https://open-meteo.com/'; a.target = '_blank'; a.rel = 'noopener';
    foot.appendChild(a);
    b.appendChild(foot);
  }

  function renderDay(d) {
    var card = d.card, mo = modeOf(d);
    var front = d.front;
    Array.prototype.forEach.call(front.querySelectorAll('.v3-dc-chip, .v3-dc-note'), function (x) { x.parentNode.removeChild(x); });
    if (mo.m === 'none') {
      card.classList.add('is-static');
      setFlip(d, false);
      card.removeAttribute('aria-pressed');
      card.removeAttribute('tabindex');
      card.setAttribute('role', 'img');
      card.setAttribute('aria-label', d.label + (mo.past ? '' : '（天氣尚未提供）'));
      if (!mo.past) front.appendChild(mk('div', 'v3-dc-note', '天氣尚未提供'));
      d.back.textContent = '';
      return;
    }
    card.classList.remove('is-static');
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.setAttribute('aria-pressed', String(card.classList.contains('is-flip')));
    card.setAttribute('aria-label', d.label + '。點一下翻面看天氣');
    front.appendChild(mk('div', 'v3-dc-chip', '🌤 天氣'));
    renderBack(d, mo.m);
  }
  function renderAll() { days.forEach(function (d) { safe(function () { renderDay(d); }); }); }

  /* ---- 啟動 ---- */
  safe(function () {
    if (window.V3_SCENE_CSS && !document.getElementById('v3-scene-css')) {
      var st = mk('style'); st.id = 'v3-scene-css'; st.textContent = window.V3_SCENE_CSS; document.head.appendChild(st);
    }
    /* 順序是「插圖 → 日期列 → 當天內容」（使用者 2026-12-16）：所有卡片放在日期列上方的同一個位置，
       只顯示目前這一天的；往下捲時插圖捲走，sticky 的日期列留在頂端 */
    var navEl = document.getElementById('dayNav');
    var host = mk('div', 'container v3-dc-host');
    if (navEl && navEl.parentNode) navEl.parentNode.insertBefore(host, navEl);
    days.forEach(function (d) {
      if (!navEl) {
        var box = d.sec.querySelector('.container');
        var hd = box && box.querySelector('.day-header');
        if (box && hd) box.insertBefore(buildCard(d), hd);
        return;
      }
      host.appendChild(buildCard(d));
    });
    var syncHost = function () {
      days.forEach(function (d) {
        if (!d.card) return;
        var on = d.sec.classList.contains('active');
        if (d.card.hidden === on) {
          d.card.hidden = !on;
          if (!on) { d.card.classList.remove('is-flip'); if (d.card.hasAttribute('aria-pressed')) d.card.setAttribute('aria-pressed', 'false'); }
        }
      });
    };
    if (navEl) {
      syncHost();
      var mo2 = new MutationObserver(syncHost);
      days.forEach(function (d) { mo2.observe(d.sec, { attributes: true, attributeFilter: ['class'] }); });
    }
    renderAll();
    window.V3DayCard = { refresh: function () { fetched = false; return refresh(); }, _parse: parse, _render: renderAll };
    refresh();
  });
})();
