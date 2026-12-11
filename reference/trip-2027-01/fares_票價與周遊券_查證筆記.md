# 票價與北陸周遊券

- 資料截至：2026-12-11（資料包 as_of）。時刻與票價是查詢當下的資料，出發前再查一次。
- 標記：【查證】有來源網址；【使用者提供】使用者說的條件或決定；【估算・未查證】一般知識或推算，沒有逐項查證（網頁上要寫「約」「估算」）。
- 內容照資料整理，沒有另外補事實。

## 1. 各段票價（日圓）

- 新幹線票價 = 乘車券（按里程）+ 特急券（按區間與座位種類）。相鄰一站的自由席特急券固定 ¥880。

- 區間：小松 ↔ 金澤；乘車券：510；自由席特急券：880；自由席合計：1390；指定席合計：2910
  - 來源：のぞみ新幹線ナビ：金澤→小松 票價｜https://expnavi.jp/faresearch/%E9%87%91%E6%B2%A2-%E5%B0%8F%E6%9D%BE/
- 區間：金澤 ↔ 新高岡；乘車券：680；自由席特急券：880；自由席合計：1560；指定席合計：3080
  - 來源：のぞみ新幹線ナビ：金澤→新高岡 票價｜https://expnavi.jp/faresearch/%E9%87%91%E6%B2%A2-%E6%96%B0%E9%AB%98%E5%B2%A1/
- 區間：金澤 ↔ 加賀溫泉；乘車券：770；自由席特急券：1870；自由席合計：2640；指定席合計：3170
  - 來源：のぞみ新幹線ナビ：金澤→加賀溫泉 票價｜https://expnavi.jp/faresearch/%E9%87%91%E6%B2%A2-%E5%8A%A0%E8%B3%80%E6%B8%A9%E6%B3%89/
- 區間：金澤 → 敦賀；乘車券：2310；自由席特急券：2640；自由席合計：4950
  - 來源：駅探：金澤→敦賀 票價｜https://ekitan.com/transit/fare/sf-6223/st-5620
- 區間：新高岡 ↔ 雨晴；乘車券：240
  - 來源：駅探：新高岡→雨晴 票價｜https://ekitan.com/transit/fare/sf-9681/st-6175
- 區間：敦賀 → 京都（雷鳥號指定席）；乘車券：1690；指定席特急券（一般期）：1730；一般期合計：3420；指定席特急券（閒散期）：1530；閒散期合計：3220；無票特急券：1530；備註：使用者的 Google 地圖截圖顯示 1/10 為 ¥3,420
  - 來源：のぞみ新幹線ナビ：京都－敦賀 票價｜https://expnavi.jp/faresearch/%E4%BA%AC%E9%83%BD-%E6%95%A6%E8%B3%80/
- 區間：敦賀 → 京都（新快速）；乘車券：1690
  - 來源：Yahoo! 路線情報：敦賀→京都｜https://transit.yahoo.co.jp/search/result/%E6%95%A6%E8%B3%80-%E4%BA%AC%E9%83%BD
- 區間：加賀溫泉站 ↔ 山中溫泉（路線巴士）；單程：470
  - 來源：NAVITIME：山中溫泉→加賀溫泉站 巴士｜https://www.navitime.co.jp/bustransit/search?orvStationCode=00257146&dnvStationCode=00042719
- 區間：小松機場 → JR 小松站（巴士）；單程：270
  - 來源：vivianexplore.tw：JR 北陸地區鐵路周遊券（小松機場到小松站）｜https://vivianexplore.tw/jr-hokuriku-area-pass/

## 2. 北陸周遊券抵用試算（每人）

- pass_price：7000；start：2027-01-07；valid_through：2027-01-10；total_value：16780；saving：9780；not_counted：1/8 回程若經新高岡再搭新幹線回金澤，可再多抵 ¥1,560
  - covered_rides：
    - date：2027-01-07；ride：小松 → 金澤；value：1390
    - date：2027-01-08；ride：金澤 → 新高岡；value：1560
    - date：2027-01-09；ride：金澤 ↔ 新高岡 來回；value：3120
    - date：2027-01-09；ride：新高岡 ↔ 雨晴 來回；value：480
    - date：2027-01-09；ride：金澤 ↔ 加賀溫泉 來回；value：5280
    - date：2027-01-10；ride：金澤 → 敦賀；value：4950
  - if_skip_amaharashi：
    - total_value：13180；saving：6180

## 3. 周遊券規則

- fact：4 天 ¥7,000，連續使用
  - 來源：JR 西日本：北陸地區鐵路周遊券｜https://www.westjr.co.jp/global/tc/ticket/pass/hokuriku/
- fact：北陸新幹線可搭區間是敦賀到黑部宇奈月溫泉，只能坐自由席；指定席要另購特急券
  - 來源：JR 西日本：北陸地區鐵路周遊券｜https://www.westjr.co.jp/global/tc/ticket/pass/hokuriku/
- fact：取票要帶預訂編號、訂票時自設的 4 位認證號碼、訂票用的信用卡、護照；綠色售票機需晶片護照
  - 來源：JR 西日本：北陸地區鐵路周遊券｜https://www.westjr.co.jp/global/tc/ticket/pass/hokuriku/
- fact：兌換後不能更改啟用日與使用期間
  - 來源：JR 西日本：北陸地區鐵路周遊券｜https://www.westjr.co.jp/global/tc/ticket/pass/hokuriku/
- fact：官網預約的可領取車站：富山、金澤、小松、京都、新大阪、大阪、關西機場（部落格整理，官網清單未讀到）
  - 來源：nicklee.tw：北陸地區鐵路周遊券（取票車站清單）｜https://nicklee.tw/1663/jwp-hokuriku-pass/
- fact：周遊券不能搭小松機場到市區的巴士
  - 來源：vivianexplore.tw：JR 北陸地區鐵路周遊券（小松機場到小松站）｜https://vivianexplore.tw/jr-hokuriku-area-pass/

## 4. 雷鳥號規則

- fact：全車指定席，沒有自由席
  - 來源：新幹線研究：雷鳥號時刻與立席特急券｜https://shinkansenkenkyu.com/time-thunderbird/
- fact：滿座時發售立席特急券，可站著搭
  - 來源：新幹線研究：雷鳥號時刻與立席特急券｜https://shinkansenkenkyu.com/time-thunderbird/
- fact：走湖西線時琵琶湖在 D 席那一側，兩個方向都一樣；普通車座位是 A、B、走道、C、D
  - 來源：雷鳥號 A 席／D 席說明｜https://banzokubiology.com/thunderbird-seat-a-d-recommend/
- fact：つるぎ與雷鳥號視為同一趟車，新幹線誤點時特急會等；敦賀標準轉乘 8 分鐘
  - 來源：交通&旅行情報局：つるぎ停靠站與敦賀轉乘｜https://tabiblo007.com/tsurugistops/
- fact：かがやき、はくたか到敦賀不一定有對應的特急；かがやき全車指定席
  - 來源：交通&旅行情報局：つるぎ停靠站與敦賀轉乘｜https://tabiblo007.com/tsurugistops/
- fact：能接特急的つるぎ一天 25 個來回，另有 5 班不接
  - 來源：JR 西日本新聞稿：2024/3/16 時刻修正（つるぎ與特急接續）｜https://www.westjr.co.jp/press/article/items/231215_00_press_daiyakaisei_hokuriku.pdf

## 5. 白川鄉巴士取消規則

- fact：付款後不能改班次，只能取消重訂
  - 來源：Japan Bus Online：FAQ（取消規則）｜https://japanbusonline.com/en/FAQ
- fact：期限前可自行在 Manage my Booking 線上取消，手續費依路線而定，取消前會顯示金額
  - 來源：Japan Bus Online：FAQ（取消規則）｜https://japanbusonline.com/en/FAQ
- fact：過了期限或沒搭車不退款；退款退回原信用卡，可能要一個月到幾個月
  - 來源：Japan Bus Online：FAQ（取消規則）｜https://japanbusonline.com/en/FAQ
- fact：因天候停駛可免手續費退款
  - 來源：Japan Bus Online：FAQ（取消規則）｜https://japanbusonline.com/en/FAQ
- fact：樂天旅遊同一條線的取消費是每人 ¥640
  - 來源：樂天旅遊：金澤－白川鄉・高山線（取消費）｜https://travel.rakuten.co.jp/bus/bin_page/119500010.html
- fact：Japan Bus Online 上要選的路線名稱是「金澤 ⇄ 高山, 岐阜縣 / 白川鄉」；「觀光旅遊巴士 相倉, 白川鄉合掌村」是固定行程的觀光團
  - 來源：Japan Bus Online：全部路線｜https://japanbusonline.com/zh-tw/AllRouteList

## 6. 估算：費用

- 合掌村巴士取消手續費：Japan Bus Online 未公開，2019 年論壇說每人每趟約 ¥100，樂天是 ¥640
- 京都一般飯店投幣洗衣行情：洗衣 ¥300、烘衣每 30 分鐘 ¥100（不是 Hotel Ecclesia 的價格）
- お花見久兵衛 ¥2,500 是 2025 年 10 月的價格，現價未確認
