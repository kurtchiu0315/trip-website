# v3 介面設計規格（2026-12-15）

v3 是蓋在同一份 HTML 上的另一層 CSS＋JS。v2 是預設介面，不能有任何改變。
核心原則：**人一次只能注意一件事**。每個畫面只有一個主角；參考資訊收起來，點了才出現；常用操作放在拇指按得到的下半部。可愛風格（粗墨框、粉彩平塗、圓角、硬邊陰影、Huninn 字型）保留。

## 1. 架構（共用基礎）

### 1.1 檔案
```
docs/assets/v3/boot.js        同步載入器（每頁 <head> 最後一行載入）
docs/assets/v3/core.css       tokens、隱藏 .v2-menu、底部分頁列、底部抽屜、focus、列印
docs/assets/v3/v3.js          共用程式：window.V3、分頁列、「更多」抽屜
docs/assets/v3/home.css + home.js            首頁
docs/assets/v3/itinerary.css + itinerary.js  行程頁
docs/assets/v3/map.css + map.js              地圖頁
docs/assets/v3/pages.css + pages.js          清單、預算、住宿
```
每個 HTML 只加一行：`<script src="…/assets/v3/boot.js"></script>`（放在 `</head>` 前，同步，不加 defer）。

### 1.2 boot.js
- 頁面種類讀 `<html>` 的 class：`v2-home`／`v2-final`／`v2-map`／`v2-checklist`／`v2-budget`／`v2-stay`。找不到就什麼都不做。
- 開關：`localStorage['ui'] === 'v3'`。網址參數 `?ui=v3`／`?ui=v2` 會先寫入 localStorage 再套用（不用重新載入；測試與分享用）。
- `window.tripUI(v)`：寫入 localStorage 後 `location.reload()`。
- v3 開啟時：`<html>` 加 class `v3` 和 `v3-<page>`（**保留 v2 的 class**），用 `document.write` 寫入 `core.css`、該頁 CSS（home→home、final→itinerary、map→map、其餘→pages），以及 `<script defer>` 的 `v3.js` 和該頁 JS。`document.write` 才會阻擋首次繪製，不會閃一下 v2。
- v3 關閉時：只在首頁，於 DOMContentLoaded 後在 `.hero` 後面插入一顆按鈕 `button.v3-try`「✨ 試試新版介面（v3）」，樣式用行內樣式寫在 boot.js 裡（墨框、黃底、圓角、高 48px、置中），不改 v2 的 CSS 檔。
- 任何一步出錯都要退回 v2（try/catch）。

### 1.3 tokens（core.css，`html.v3`）
```
--v3-s1:4px; --v3-s2:8px; --v3-s3:12px; --v3-s4:16px; --v3-s5:24px;
--v3-fs-sm:14px; --v3-fs:16px; --v3-fs-lg:19px; --v3-fs-xl:24px;
--v3-tap:48px; --v3-tab-h:60px;
--v3-now:var(--v2-yellow); --v3-booked:var(--v2-green); --v3-warn:var(--v2-coral);
--v3-muted:#6A635F;
--v2-menu-h:0px;          /* 既有的 sticky／scroll-margin 都用這個變數，會自動歸零 */
```
字重只用 400 和 700。內文最小 16px，標籤最小 14px。可點的東西最小 44px，主要按鈕 48px。
墨灰字可以放在珊瑚、黃、綠、水色上；**不要用白字配珊瑚**。

### 1.4 底部分頁列 `nav.v3-tab`（v3.js 建立）
- `html.v3 .v2-menu{display:none}`（不要搬動它；舊程式會量它的高度，display:none 時為 0，剛好）。
- 5 格：**首頁、行程、地圖、清單、更多**。前四格的 href 從 `.v2-menu a` 讀（用 href 結尾比對 `index.html`、`final/`、`map/`、`checklist/`），目前頁加 `aria-current="page"` 和黃底。圖示在上（22px），文字在下（12px 粗體）。
- 手機：`position:fixed; left:0; right:0; bottom:0; height:var(--v3-tab-h)` 加 `padding-bottom:env(safe-area-inset-bottom,0px)`，紙白底、上緣 3px 墨線。`body{padding-top:0; padding-bottom:calc(var(--v3-tab-h) + 12px)}`。
- 桌機（≥900px）：同一個元素變成底部置中的浮動膠囊（`max-width:520px; bottom:16px; 四邊墨框; 圓角 999px; 硬邊陰影`）。
- 地圖頁的 body 是 `height:100%; overflow:hidden` 的直向 flex，padding 由 map.css 處理。
- 列印時隱藏。

### 1.5 「更多」抽屜與 `window.V3`
```js
V3.page                      // 'home' | 'final' | 'map' | 'checklist' | 'budget' | 'stay'
V3.now()                     // Date；網址有 ?now=2027-01-09T14:00 時用它（當地時間），方便測試
V3.dayIndex()                // 行程第幾天（1–11），不在 2027-01-07～01-17 之間回傳 0。用 V3.now() 的當地日期
V3.sheet({ id, title, body })// 建立底部抽屜，回傳 { el, open(), close(), toggle() }；一次只開一個；有半透明底幕；Esc 和點底幕會關；body 可以是節點或 HTML 字串
V3.addTool({ label, icon, onClick, order })   // 在「更多」抽屜的「這一頁」區塊加一顆按鈕（各頁 JS 用）
V3.addToolNode(node)         // 把既有節點（例如行程頁的三顆工具按鈕）原樣搬進「這一頁」區塊，保留 id 和事件
V3.store.get(k, def) / V3.store.set(k, v)     // localStorage，key 自動加前綴 '2027-01:v3.'；JSON
V3.toast(text)               // 底部小提示，2.5 秒消失，位置在分頁列上方
```
「更多」抽屜內容，由上到下：
1. 「這一頁」：各頁用 `V3.addTool`／`addToolNode` 加的工具；沒有就不顯示這一區。
2. 「其他頁面」：預算、住宿（大按鈕，52px 高）。
3. 最下面：「↩ 回到舊版介面（v2）」→ `tripUI('v2')`。

抽屜樣式：`position:fixed; left:0; right:0; bottom:0; max-height:75vh; overflow:auto`，上方圓角 22px、3px 墨框、紙白底，上緣一條小把手；z-index 高於分頁列。開啟時 `body` 不捲動。動畫用 transform 的 transition（`prefers-reduced-motion` 時不動）。

### 1.6 其他共用規則
- `html.v3 :focus-visible{outline:3px solid var(--v2-ink); outline-offset:2px}`。
- `@media print`：隱藏分頁列、抽屜；`body padding-bottom:0`；所有 v3 收合的內容強制顯示。
- sw.js：v3 的檔案全部加進 `PRECACHE`，`CACHE` 版本加一。
- v3 的程式都要在既有程式之後執行（defer），不改既有的 JS 檔。
- 新加的節點 class 一律用 `v3-` 開頭。
- 截圖環境沒有表情符號字型，截圖裡表情符號是方框，這不是錯誤。

## 2. 首頁（home.css、home.js）

第一屏的主角是「現在」卡，其他都收起來。
1. Hero 壓縮：`.hero-art` 限高約 130px（置中裁切，動畫保留），h1 22px，`.hero-sub` 只留第一行。
2. 「現在」卡：沿用 `#count`，放在 hero 正下方。
   - 出發前：倒數（縮小成一列）＋一顆全寬主按鈕「✅ 行前清單」→ `checklist/index.html`。
   - 旅程中（`V3.dayIndex()>0`）：標題「Day N・1/9（六）」，顯示今晚住哪（從 `.stays .card` 依日期取 h2 和地址），主按鈕「看今天的行程」→ `final/index.html#day-N`（沿用 `#countGo` 的連結邏輯，改成全寬 52px）。Day 1 把去程航班、Day 11 把回程航班卡搬到這張卡下面。
3. `.tiles`：有分頁列以後不需要大磚塊。隱藏 `.tile small`，改成一排 4 顆小方塊（圖示＋標題，≥64px 高）；「旅行手冊」標題隱藏。
4. 航班：`.flights` 包成收合區，預設只顯示一行摘要「去 1/7 11:50 IT252｜回 1/17 18:55 IT213」，點了展開。出發日和回程日自動展開。
5. 住宿：每張 `.stays .card` 預設只顯示日期、名稱、地址；其餘收合，點標題展開。依日期自動展開「今晚」那間並加徽章、排到最前面（CSS `order`，不搬 DOM）。出發前全部收合。大阪那間收合時要留「⚠️ 注意」標記（沒有電梯、沒有櫃檯）。每張卡加一顆「📍 地圖」按鈕（用地址組 Google Maps 連結）。第一張卡整張是連結（`a.card.stay.is-link`）：v3 要讓它不會誤觸（只有 `.stay-go` 可點）。
6. `#installBtn` 移到頁面最下面，次要樣式。
- 不能弄丟：`#count` 的三種狀態、`#countGo` 的深層連結、航班完整資訊、三間住宿的日文名與地址、大阪住處的注意事項、`.stay-go`、`#installBtn`／`#installHelp`、`#stay` 錨點、`prefers-reduced-motion`。

## 3. 行程頁（itinerary.css、itinerary.js）

目標：第一張卡從 y≈670 提前到 y≤190；一天從 4～7 個螢幕縮到約 1.5 個螢幕；固定在頂端的東西從 133px 降到 48px。

### 3.1 導覽與外框
1. `.site-header`：隱藏（h1 和日期在首頁已經有）。三顆工具按鈕（`#jaToggle`、`#suggToggle`、`#copyDayBtn`）用 `V3.addToolNode` **原節點**搬進「更多」抽屜；`#suggToggle` 在 v3 隱藏（功能併入「全部展開／收合」）。另加工具：「全部展開／全部收合（今天）」和「標籤說明」（把圖例內容放進一個抽屜）。
2. `.flight-banner`：只有 Day 1 和 Day 11 顯示（看 `.day-section.active` 的 id；換天時更新）。文字溢出要修（可換行或縮字）。
3. `#dayNav`：`top:0`、高 48px、按鈕單行「1/9 六」（隱藏 `DAY n` 那行和 `<br>`），按鈕高 36px、最小寬 64px；左右漸層提示可捲。捲動容器必須還是 `#dayNav`（`centerTab()` 用它的 scrollLeft）。改完高度後觸發一次 `window` 的 `resize`，讓 `--nav-h` 重算。
4. `.day-header`：壓到 ≤56px（圓章 40px、副標一行截斷）。
5. `.kind-legend`：隱藏。
6. 每天最下面加「← 前一天｜後一天 →」兩顆大按鈕（48px 高，呼叫 `window.showDay(n±1)`；第一天、最後一天只顯示一顆）。放在 `.timeline` **外面**。
7. `#backToTop`：`bottom` 改到分頁列上方，44px。`.rain-fab` 跟著上移。
8. 換天落點：v2 的 `showDay` 包裝會用 `.v2-menu` 的高度（v3 為 0）和 `nav.previousElementSibling` 的底邊算位置；航班列 `display:none` 時會算錯。v3 再包一層 `window.showDay`：呼叫原函式（保留 `opts.noScroll`）後，如果沒有 noScroll，自己把捲動位置設成「`.day-section.active` 的頂端 − `#dayNav` 高度」（不小於 0）。`html.v3 .day-section{scroll-margin-top:calc(var(--nav-h,48px) + 8px)}`。深層連結 `#day-3` 載入後也要落在正確位置。

### 3.2 卡片
原則：**不搬動、不包裝 `.timeline-item`**，只加 class 和插入 `v3-` 節點。`copyDay()` 只走 `.timeline` 的直接子元素，並讀每張卡第一個 `.tl-time`、`.tl-title`；新節點不可用這兩個 class，也不可塞東西進 `.tl-title`。

1. 收合：預設每張卡加 `v3-closed`；CSS `html.v3 .timeline-item.v3-closed > :not(.tl-header):not(.v3-sum){display:none}`。`.tl-header` 整列可點（最小 48px，右側 `▾`／`▴`）；事件委派，排除 `a, button, label, input, select`。展開內容淡入 150ms，不做高度動畫。收合時若標題已捲出畫面，捲回標題。
   - `is-suggest` 的 7 張卡：既有的 `initSuggest` 已經在 `.tl-header` 綁了點擊並切換 `is-collapsed`。v3 **不要**再綁；把 `is-collapsed` 當成它們的收合狀態（CSS 同樣處理），隱藏 `.sugg-toggle`。
   - 狀態記在 `sessionStorage`（key `2027-01:v3.open`，值是「day-序號」清單）。
2. 摘要列 `div.v3-sum`（插在 `.tl-header` 後面；沒有任何膠囊就不插）：
   - 「✓ 已訂」：卡片文字符合 `/已預約|已訂位|已訂：|已訂（|已買/` 時（綠底）。
   - 「⚠️ ＋第一個 `.tip.warn b` 的文字」：只顯示一則（珊瑚底）。
   - 「N 個方案・目前 X」：卡片內 `.plan` 多於 1 個時；X 讀 `.tl-plan` 的文字。切換方案後要更新（聽 `.plan-dot`、`.plan-arrow` 的 click 和 `.plans` 的 touchend 後重讀）。
   - 「📍」：44px 圖示鈕，href 複製自卡片的 `.map-link`（原連結不動）。
   - 標題 `-webkit-line-clamp:2`。只有 1 個方案的卡：隱藏 `.plans-nav` 和 `.tl-plan`。
3. 種類外觀：`is-main` 左側珊瑚色條；`is-flex` 黃色虛線框；判斷種類只用 class，不要比對 `.tl-kind` 的文字（v2 已改寫成「電車／巴士／必去」）。
4. 交通卡（`is-move`）收合時是細連接列（約 44–48px）：沒有粗外框，時間軸上的虛線列「16:40 🚌 標題（單行截斷）›」。展開後恢復完整卡片。不要改寫 `.tl-title`；用 CSS 讓它單行截斷。
5. 睡前確認（`is-night`）：永遠展開、水藍底。每個 `<li>` 前加 44px 勾選框，狀態存 `V3.store`（key 含天數與序號）。在 `.timeline` **上方**（`.day-header` 後）加一顆膠囊「🌙 睡前 N 件事」，點了捲到該卡；全部勾完顯示「🌙 睡前確認完成」。
6. 現在／下一個：`.day-section[data-date]` 等於 `V3.now()` 的當地日期時才啟用。只解析符合 `^\d{2}:\d{2}$` 的 `.tl-time`。時間 ≤ 現在的最後一張卡加 `v3-now`（自動展開、黃色粗框、「現在」膠囊放在 `.v3-sum`）；下一張加 `v3-next`（摘要列顯示「還有 N 分」或「N 小時 M 分」）；更早的加 `v3-past`（`opacity:.6`）。21:00 以後「現在」改指向 `is-night` 卡。每 60 秒和 `visibilitychange` 時重算；換天後重算。
7. Day 3 的大分頁（`.mtabs`，純 CSS radio）：**不可在 `.mtabs` 內插入或重排 `input` 和 `.mtab-panel`**。
   - 記住選擇：radio 的 id 和各 `.plans` 的方案序號存 `V3.store`，載入時用 `.click()` 重播（切方案一律用 `.plan-dot` 的 `.click()`，不要自己切 class）。
   - 表格當選擇器：`.route-board table.rb tbody tr` 的第 i 列（不含 `.rb-sec` 列）點擊時，呼叫同一個容器（同一個 `.mtab-panel`，或沒有 mtabs 時同一張卡）內 `.plan-dot[data-i=i]` 的 `.click()`；列數和方案數相同時才啟用。目前選的列加粗框（黃底）。
   - 收合時摘要顯示目前選擇，例如「① 雨晴海岸・B」。
8. 提示框：展開後 `.tip.warn` 排在最前面（CSS `order`），`.tip.info`、`.tip.near` 視覺較輕（無框、淺底）。
9. `.map-link` 最小高 44px。
10. 列印：`v3-closed` 的內容全部顯示。
- 不能弄壞：`showDay`（含 hash、`lastDay`、today 自動選、左右滑動、方向鍵）、`initPlans`（會改寫 `.tl-title.innerHTML`、`.tl-icon`、`.tl-plan`；不可替換或快取這三個節點）、`copyDay`、`toggleJa`、`#backToTop` 的 `.visible`、`.rain-fab` 的 `hidden`、`.scroll-slack`、`beforeprint`／`afterprint`。`main` 的左右滑動只排除 `.plans, .spot-photos`；v3 新增的橫向捲動元件要自己擋 touchstart。

## 4. 地圖頁（map.css、map.js）

主角是地圖。控制項收成三顆：日期、圖層、彈性方案。抽屜一次只開一個。**不改 `docs/assets/map.js`**。
1. 版面：`.filters`、`.statusbar` 浮在地圖上（fixed），`#map` 佔滿分頁列以上的全部高度。版面變動後 `window.dispatchEvent(new Event('resize'))`（Leaflet 會自己 invalidateSize）；不要在第一次 render 前觸發。
2. 日期：頂端置中一顆膠囊「‹ Day3 01/09 ›」（48px 高）。左右箭頭對 `#dayChips .chip` 的前後一顆呼叫 `.click()`；點中間開啟日期抽屜，裡面是原本的 `#dayChips`（改成 4 欄 grid，不橫捲；**原節點**搬進抽屜，不改 chip 的文字，`?day=N` 用文字比對）。目前日期讀 `#dayChips .chip[aria-pressed="true"]`，chip 被點後更新膠囊文字並關抽屜。
3. 圖層：右上一顆「圖層」鈕（48px）。`#catChips` 原節點搬進抽屜（`appendChild` 保留事件），分兩組標題：「顯示哪些點」「地圖顯示」（如果難以分組，就一組）。推薦景點為 0 時隱藏那顆。圖例也放在抽屜底部（`.legend-ctl` 每次 render 會被重寫：用 MutationObserver 複製它的 innerHTML；`html.v3 .legend-ctl{display:none}`）。
4. 「全部」檢視自動關時間標籤：`全部` chip 為 pressed 時，若「顯示時間」chip 為開就代點一次並記住；切回單日再開回來。
5. 彈性方案：`.flex-ctl` 用 CSS 改成貼在分頁列上方的底部面板（`left:0; right:0`，`.flex-panel` 寬 100%、`max-height:40vh; overflow:auto`），地圖上半仍然看得到。`.fp-btns button`（`.pk`）放大到 44px。`renderPanel()` 每次重寫 innerHTML，所以內層只能靠 CSS。map.js 用 `hidden` 屬性控制 `.flex-ctl`、`.legend-ctl`、`.home-ctl`：寫 `display` 時要加 `:not([hidden])`。
6. 右下拇指區：`#locateBtn` 變成 48px 圓形 FAB（分頁列上方 12px）；`.home-ctl`（回到全觀）移到它上方；手機隱藏 `.leaflet-control-zoom`（桌機保留）。`#status` 改成小提示：文字變化時顯示 3 秒（MutationObserver），平常隱藏。
7. 彈窗：「在 Google Maps 開啟」是全寬主按鈕；「看這天的行程」是次要連結。
- 不能弄壞：`?day=N`、每日視角記憶（sessionStorage `mapViews`）、方案選擇（localStorage `mapPlanSel`）、全域 click 委派（`[data-slot][data-k]`、`[data-act=panel|alts|resetA|home]`；節點可移動，不可複製後丟屬性，不可 stopPropagation）、換方案保留縮放、彈窗內換方案後自動重開、OSM attribution 可見。

## 5. 清單、預算、住宿（pages.css、pages.js）

### 5.1 清單
1. `.summary` 改成置頂細條：「待辦 N 項・有時限 M 項」（未勾選且標籤是 when／must／need 的項目；M 是其中 when 的數量）。用 MutationObserver 監看 `#count`（`uncheckAll()` 不會觸發 change）。`.summary .hint` 隱藏。
2. 篩選膠囊：「待辦｜全部」（預設「待辦」：只顯示未勾選且是 when／must／need 的項目；「全部」顯示全部）。選擇存 `V3.store`。
3. `.item .d` 預設隱藏；每項右側加「⌄」鈕（44px）展開說明。`label.t` 維持勾選。
4. 群組 `.panel` 的 `.panel-head` 可點擊收合；在「全部」模式預設只展開 `book` 群組。狀態存 `V3.store`。
5. `.item.checked` 排到群組最後並淡化（`.panel-body` 改 flex column 用 `order`，不搬 DOM）。
6. 核取方塊放大到 44px 的可點範圍。列印鈕和「全部取消勾選」移進「更多」抽屜（`V3.addToolNode`／`addTool`）。
- 不能弄壞：localStorage key `2027-01:chk.<群組>.<項目>`；id `cb-*`、`item-*`、`meta-*`、`#pct`、`#count`、`#bar`、`#groups`；列印時全部展開。

### 5.2 預算
1. `.total-card`（sticky 底部 178px）：平時只留 `.total-row` 一列（約 56px），貼在分頁列上方；點了展開 `#breakdown` 和 `.rate-row`。
2. 共同支出包成收合區，預設收合，標題列顯示小計。
3. 旅程中：依 `V3.dayIndex()` 呼叫 `togglePanel(N)` 展開今天（若還沒開）、加「今天」標記、捲到那裡。出發前不動。
4. `p.hint` 隱藏；「清空重填」和「複製明細」放進「更多」抽屜。
- 不能弄壞：key `2027-01:budget2.*`；展開一律呼叫 `togglePanel(n)`；改輸入值後派發 `input` 事件；不要在 `#breakdown` 裡放 v3 節點；不要重繪 `#days`、`#sharedBody`。

### 5.3 住宿（Visit Japan Web 欄位頁）
1. `.lead` 縮成一句；其餘說明和 `.note` 收進「說明」展開鈕。
2. `.row` 加 1～5 順序編號（CSS counter）。點過「複製」的列加 `v3-copied` 常駐打勾（sessionStorage）。
3. 電話列的長說明收合，只顯示「待補」。
- 不能弄壞：複製腳本用 `b.parentNode.querySelector('.v')` 並取 `v.childNodes[0]`；按鈕不可移出 `.row`，`.v` 開頭不可插入節點，保留 `data-c`。

## 6. 測試方式
本機伺服器：`http://localhost:8765/`（serves `docs/`）。
```
export LD_LIBRARY_PATH=/tmp/claude-1000/s/152118877850/scratchpad/pw/root/usr/lib/x86_64-linux-gnu:/tmp/claude-1000/s/152118877850/scratchpad/pw/root/usr/lib
node /tmp/claude-1000/s/152118877850/scratchpad/v3/shoot.js <urlPath> <out.png> [width=390] [height=844] [full 0|1] ["截圖前要執行的 JS"]
```
- v3：網址加 `?ui=v3`。模擬旅程中：再加 `&now=2027-01-09T14:00`。行程頁指定天：`#day-3`。
- shoot.js 會印出頁面的 JS 錯誤（`errors: []` 才算通過）。
- 每個頁面至少驗：手機 390×844 第一屏、捲動後、桌機 1280×800；v2（不加參數）外觀不變。
