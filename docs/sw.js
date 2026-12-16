/* Service Worker：整個網站（首頁、行程表、地圖資料、Check List、預算、住宿）沒網路時也能開啟
 *
 * 策略
 *   - install：預先快取下面 PRECACHE 的所有頁面、樣式、程式、資料
 *   - fetch  ：同源請求一律 network-first，成功就更新快取，失敗才回快取
 *   - 跨網域請求（Google Fonts、Google Maps、Leaflet、地圖圖磚）不攔截
 *
 * 不用 cache-first 的原因：行程內容持續修正，舊快取會讓新版 HTML 配到舊版 CSS。
 * 改版時把 CACHE 的版本號 +1，舊快取會在 activate 時清掉。
 * hero 照片（約 11 MB）不預先快取，看過的才存。
 */
const CACHE = 'site-v55';

const PRECACHE = [
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './assets/offline.js',
  './assets/base.css',
  './assets/itinerary.css',
  './assets/itinerary.js',
  './assets/map.css',
  './assets/map.js',
  './assets/spot.css',
  './assets/spot.js',
  './assets/checklist.css',
  './assets/checklist.js',
  './assets/budget.css',
  './assets/budget.js',
  './assets/hero/hero.js',
  './assets/v2/core.css',
  './assets/v2/home.css',
  './assets/v2/itinerary.css',
  './assets/v2/itinerary.js',
  './assets/v2/pages.css',
  './assets/v2/map.css',
  './assets/v2/v2.js',
  './assets/v3/core.css',
  './assets/v3/home.css',
  './assets/v3/home.js',
  './assets/v3/itinerary.css',
  './assets/v3/itinerary.js',
  './assets/v3/map.css',
  './assets/v3/map.js',
  './assets/v3/pages.css',
  './assets/v3/pages.js',
  './assets/v3/boot.js',
  './assets/v3/v3.js',
  './assets/v3/scenes.js',
  './assets/v3/daycard.js',
  './assets/v3/daycard.css',

  './2027-01/',
  './2027-01/index.html',
  './2027-01/trip.js',
  './2027-01/final/index.html',
  './2027-01/map/index.html',
  './2027-01/map/spot.html',
  './2027-01/map/places.json',
  './2027-01/map/routes.json',
  './2027-01/checklist/index.html',
  './2027-01/budget/index.html',
  './2027-01/stay/index.html',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // 單檔失敗不讓整個安裝失敗；cache: 'reload' 避免存到瀏覽器的舊 HTTP 快取
      .then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(new Request(url, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // 舊版每趟一支的快取叫 trip-*，一起清掉
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE && (k.startsWith('site-') || k.startsWith('trip-')))
            .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        // ignoreSearch：CSS / JS 帶 ?v= 版本參數，預先快取的是不帶參數的網址
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === 'navigate') {
          // 「…/final/」這種資料夾網址對到 index.html；都沒有就回這趟的首頁（根目錄沒有首頁，是 404）
          const dir = url.pathname.endsWith('/') ? await caches.match(url.pathname + 'index.html') : null;
          return dir || caches.match('./2027-01/index.html');
        }
        return Response.error();
      })
  );
});
