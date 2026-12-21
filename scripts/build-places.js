#!/usr/bin/env node
/*
 * 從 docs/<trip>/final/index.html 擷取行程地點，用 OpenStreetMap Nominatim 查經緯度，
 * 產生 docs/<trip>/map/places.json 供地圖頁使用。
 *
 *   node scripts/build-places.js                 正在規劃的那一趟（scripts/lib/trip.js 的 DEFAULT）
 *   node scripts/build-places.js --trip 2026-09  指定哪一趟
 *
 * 行程表是唯一事實來源；改完行程重跑本腳本即可同步地圖。
 * 已查過的座標會沿用 places.json 舊值（除非加 --refresh），避免重複打 Nominatim；
 * 其他趟的 places.json 也會拿來當快取 —— 同一個地點兩趟都去，不必再查一次。
 *
 * Nominatim 使用規範：每秒至多 1 次請求、必須帶可識別的 User-Agent。
 * https://operations.osmfoundation.org/policies/nominatim/
 */

const fs = require('fs');
const path = require('path');

const TRIPS = require('./lib/trip');
const TRIP = TRIPS.resolve();
const SRC = TRIP.itinerary;
const RECO_SRC = path.join(TRIP.root, 'data', 'attractions.json');
const OUT = path.join(TRIP.mapDir, 'places.json');
const rel = (p) => path.relative(TRIP.root, p).replace(/\\/g, '/');
const REFRESH = process.argv.includes('--refresh');
const UA = 'trip-website/1.0 (personal travel itinerary map)';

/* Nominatim 對少數地點解析不佳，這裡指定更精確的查法 */
/* 門牌級座標：Nominatim 對日本地址只查得到「丁目」的中心，步行路線會差一兩百公尺。
 * 這裡的座標來自國土地理院「地址檢索」（https://msearch.gsi.go.jp/address-search/AddressSearch?q=地址），
 * 優先於 QUERY_OVERRIDE 與快取 */
// 2027-01 這趟的門牌座標（來源：國土地理院地址檢索，key 是 map-link ?q= 的內容）
const FIXED_COORDS = {
  '石川県金沢市広岡2-13-27': {
    lat: 36.58033, lon: 136.643372,
    osm: '石川県金沢市広岡二丁目１３番２７号（國土地理院 地址檢索）',
    geocodedQuery: 'GSI 石川県金沢市広岡2-13-27',
  },
  '京都府京都市北区衣笠馬場町42-9': {
    lat: 35.037766, lon: 135.731171,
    osm: '京都府京都市北区衣笠馬場町４２番地（國土地理院 地址檢索）',
    geocodedQuery: 'GSI 京都府京都市北区衣笠馬場町42-9',
  },
  '京都府京都市中京区天性寺前町525': {
    lat: 35.00927, lon: 135.767014,
    osm: '京都府京都市中京区天性寺前町５２５番地（國土地理院 地址檢索）',
    geocodedQuery: 'GSI 京都府京都市中京区天性寺前町525',
  },
  '石川県金沢市七曲町ハ132-1': {
    lat: 36.50674, lon: 136.72013,
    osm: '七菜（金澤市七曲町ハ132-1）的位置，2026-12-21 更正',
    geocodedQuery: '石川県金沢市七曲町ハ132-1',
  },
  '大阪府大阪市西成区太子1-3-22': {
    lat: 34.648708, lon: 135.50386,
    osm: '大阪府大阪市西成区太子一丁目３番２２号（國土地理院 地址檢索）',
    geocodedQuery: 'GSI 大阪府大阪市西成区太子1-3-22',
  },
  '新今宮駅 南海 大阪市西成区': {
    lat: 34.6501425, lon: 135.5002187,
    osm: 'OSM 車站 node 新今宮（南海電気鉄道）',
    geocodedQuery: 'OSM station node 新今宮 南海',
  },
  '大阪府大阪市中央区道頓堀1-6-18': {
    lat: 34.668793, lon: 135.501572,
    osm: '大阪府大阪市中央区道頓堀一丁目６番１８号（國土地理院 地址檢索）',
    geocodedQuery: 'GSI 大阪府大阪市中央区道頓堀1-6-18',
  },
  '京都府京都市東山区桝屋町351-3': {
    lat: 34.998192, lon: 135.781677,
    osm: '京都府京都市東山区桝屋町３５１番地（國土地理院 地址檢索）',
    geocodedQuery: 'GSI 京都府京都市東山区桝屋町351-3',
  },
  '京都府京都市中京区中島町87': {
    lat: 35.008766, lon: 135.769897,
    osm: '京都府京都市中京区中島町８７番地（國土地理院 地址檢索）',
    geocodedQuery: 'GSI 京都府京都市中京区中島町87',
  },
  '京都府京都市中京区西ノ京永本町23': {
    lat: 35.011074, lon: 135.737976,
    osm: '京都府京都市中京区西ノ京永本町２３番地（國土地理院 地址檢索）',
    geocodedQuery: 'GSI 京都府京都市中京区西ノ京永本町23',
  },
  '大阪府大阪市浪速区大国1-4-10': {
    lat: 34.654282, lon: 135.496307,
    osm: '大阪府大阪市浪速区大国一丁目４番１０号（國土地理院 地址檢索）',
    geocodedQuery: 'GSI 大阪府大阪市浪速区大国1-4-10',
  },
  // 以下是 Nominatim 查名稱會落到別處（例如查「二条駅」落到靜岡縣），改用已核對的座標。
  // 來源：Nominatim（指定京都市／大阪市範圍）、國土地理院地址檢索、或 OSM route relation 的車站 node（備註有寫）
  '石川県金沢市片町2-31-36': { lat: 36.560047, lon: 136.650223, osm: '國土地理院地址檢索：石川県金沢市片町二丁目３１番３６号（焼肉ハウス大将軍 金沢店）', geocodedQuery: 'GSI 石川県金沢市片町2-31-36' },
  '香林坊大和': { lat: 36.562408, lon: 136.654358, osm: '國土地理院地址檢索：石川県金沢市香林坊一丁目１番１号（香林坊大和）', geocodedQuery: 'GSI 石川県金沢市香林坊1-1-1' },
  '大阪府大阪市中央区大手前1-7-31': { lat: 34.689873, lon: 135.517899, osm: '國土地理院地址檢索：大阪市中央区大手前一丁目７番３１号（OMM ビル，KFS 大阪店在 B1F）', geocodedQuery: 'GSI 大阪府大阪市中央区大手前1-7-31' },
  '大阪府大阪市中央区難波千日前13-11': { lat: 34.664051, lon: 135.50264, osm: '國土地理院地址檢索：大阪市中央区難波千日前１３番１１号（マスザキヤ 難波本店）', geocodedQuery: 'GSI 大阪府大阪市中央区難波千日前13-11' },
  '白川郷 荻町合掌造り集落': { lat: 36.2620171, lon: 136.9068702, osm: 'Nominatim：白川郷（荻町）', geocodedQuery: '白川郷 荻町' },
  'ポケモンセンターキョウト 京都市': { lat: 35.0025193, lon: 135.7597267, osm: '近似：京都市営地下鉄烏丸線 四条站（店在 SUINA 室町，與四條站直通）的 OSM 車站 node', geocodedQuery: 'OSM relation 536800 四条' },
  '京都髙島屋 京都市下京区': { lat: 35.003074, lon: 135.768425, osm: 'Nominatim（京都市範圍）髙島屋, 真町, 下京区', geocodedQuery: '髙島屋 京都市下京区' },
  '三条京阪駅 京都市': { lat: 35.0091943, lon: 135.7734416, osm: 'OSM route relation 536803 的 三条京阪 車站 node', geocodedQuery: 'OSM relation 536803 三条京阪' },
  '二条駅 京都市中京区': { lat: 35.0116917, lon: 135.7411165, osm: 'OSM route relation 536803 的 二条 車站 node', geocodedQuery: 'OSM relation 536803 二条' },
  '嵐山 竹林の小径 京都市右京区': { lat: 35.016795, lon: 135.671265, osm: 'Nominatim（京都市範圍）竹林の道, 嵯峨小倉山田淵山町', geocodedQuery: '竹林の小径' },
  '金閣寺 京都市北区': { lat: 35.0395242, lon: 135.7295334, osm: '國土地理院地址檢索：金閣寺町（寺所在的町，近似）', geocodedQuery: 'GSI 金閣寺' },
  '四条河原町 京都市': { lat: 35.005592, lon: 135.769099, osm: '近似：河原町通 近江屋跡（四條河原町北側約 300 m，Nominatim）', geocodedQuery: '阪急京都河原町' },
  '清水寺 京都市東山区': { lat: 34.994666, lon: 135.784938, osm: 'Nominatim（京都市範圍）本堂舞台, 清水一丁目', geocodedQuery: '清水寺 本堂' },
  '伏見稲荷大社 京都市伏見区': { lat: 34.967519, lon: 135.77971, osm: 'Nominatim 伏見稲荷大社, 伏見区', geocodedQuery: '伏見稲荷大社 京都市伏見区' },
  '道頓堀 大阪市中央区': { lat: 34.668533, lon: 135.503204, osm: '國土地理院地址檢索：大阪市中央区道頓堀', geocodedQuery: 'GSI 道頓堀' },
  'かに道楽 道頓堀本店 大阪市中央区': { lat: 34.668863, lon: 135.501501, osm: 'Nominatim（大阪市範圍）かに道楽, とんぼりリバーウォーク, 道頓堀一丁目', geocodedQuery: 'かに道楽' },
  '新世界 通天閣 大阪市浪速区': { lat: 34.652539, lon: 135.506309, osm: 'Nominatim（大阪市範圍）通天閣', geocodedQuery: '通天閣' },
  '京都ゑびす神社': { lat: 34.9998536, lon: 135.7719055, osm: 'Nominatim 京都ゑびす神社, 東山区', geocodedQuery: '京都ゑびす神社' },
  '大阪木津卸売市場': { lat: 34.657272, lon: 135.500013, osm: 'Nominatim（大阪市範圍）大阪木津卸売市場, 敷津東二丁目', geocodedQuery: '木津卸売市場' },
  '関西国際空港': { lat: 34.4358178, lon: 135.2436868, osm: 'OSM 南海 空港急行 relation 18668904 的 関西空港 車站 node（第 1 航廈前）', geocodedQuery: 'OSM relation 18668904 関西空港' },
  '住吉大社 大阪市住吉区': { lat: 34.6130027, lon: 135.4931012, osm: 'Nominatim（大阪市範圍）住吉大社, 住吉二丁目, 住吉区', geocodedQuery: '住吉大社' },
  'LUCUA South 大阪市北区': { lat: 34.7034091, lon: 135.4975597, osm: '近似：Osaka Metro 御堂筋線 梅田站的 OSM 車站 node（LUCUA South 在大阪站南側，步行數分鐘）', geocodedQuery: 'OSM relation 8028808 梅田' },
  'あべのハルカス 大阪市阿倍野区': { lat: 34.6457685, lon: 135.5140068, osm: 'Nominatim あべのハルカス', geocodedQuery: 'あべのハルカス 大阪市阿倍野区' },
  'ユニバーサル・スタジオ・ジャパン 大阪市此花区': { lat: 34.666585, lon: 135.428015, osm: '國土地理院地址檢索：ユニバーサル・スタジオ・ジャパン', geocodedQuery: 'GSI ユニバーサル・スタジオ・ジャパン' },
};

/* 這趟另外查證過的座標（data/trips/<trip>/coords.json，格式 { "coords": { "<?q= 的內容>": { lat, lon, osm } } }），
 * 和 FIXED_COORDS 同等優先；整天切換 .day-pick 其他方案的地點放這裡，不必再改程式 */
const TRIP_COORDS = path.join(TRIP.data, 'coords.json');
if (fs.existsSync(TRIP_COORDS)) {
  const extra = JSON.parse(fs.readFileSync(TRIP_COORDS, 'utf8')).coords || {};
  for (const q of Object.keys(extra)) {
    if (!FIXED_COORDS[q]) FIXED_COORDS[q] = Object.assign({ geocodedQuery: rel(TRIP_COORDS) }, extra[q]);
  }
}

/* 彈性行程各方案（B～E，以及沒有 map-link 的方案 A）的地點座標。
 * 店家座標取食べログ地圖頁，景點與車站用 Nominatim 查過再逐一核對；見 data/plan-coords.json */
const PLAN_COORDS = path.join(TRIP.root, 'data', 'plan-coords.json');

/* Nominatim 查名稱會落到別處的地點（2027-01 這趟目前沒有；有就寫在這裡） */
const QUERY_OVERRIDE = {
};

const strip = (s) => s.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

const MAP_LINK = /<a class="map-link" href="https:\/\/maps\.google\.com\/maps\?q=([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
const toQuery = (q) => decodeURIComponent(q).replace(/\+/g, ' ');

/* 彈性行程的所有方案：地圖上可以切換要看哪一個方案。
 * 方案 A 的地點以卡片本身的 map-link 為準（和 places 裡的行程地點一致），
 * B～E（以及沒有 map-link 的方案 A）取方案小卡 .plan-ref 裡的 .pr-map */
function extractSlot(item, base) {
  const itemLinks = [...item.matchAll(MAP_LINK)].map((m) => ({ label: strip(m[2]), query: toQuery(m[1]) }));
  // 大分頁（.mtabs，互斥的選項）：第一個分頁的方案各自一個代號（取 .plan-tag），
  // 其他分頁整頁算一個方案，代號、標題、地點寫在分頁的 data-k／data-title／data-q／data-label
  if (item.includes('class="mtabs"')) {
    const panels = item.split('<div class="mtab-panel"').slice(1);
    const plans = [];
    for (const pn of panels) {
      const attr = (name) => ((pn.match(new RegExp('^[^>]*\\bdata-' + name + '="([^"]*)"')) || [])[1] || '');
      if (attr('k')) {
        plans.push({ k: attr('k'), icon: '', title: attr('title'), head: attr('title'),
          pts: attr('q') ? [{ label: attr('label') || attr('q'), query: attr('q') }] : [] });
        continue;
      }
      const tr = pn.split('<div class="plans-track">')[1] || '';
      for (const b of tr.split(/(?=<div class="plan[ "][^>]*data-i=")/).slice(1)) {
        const k = strip((b.match(/<span class="plan-tag">([\s\S]*?)<\/span>/) || [])[1] || '');
        const head = strip((b.match(/<div class="plan-head">([\s\S]*?)<\/div>/) || [])[1] || '').replace(new RegExp('^' + k), '');
        plans.push({ k, icon: '', title: head, head, pts: itemLinks });
      }
    }
    return Object.assign(base, { plans });
  }
  const track = item.split('<div class="plans-track">')[1] || '';
  const blocks = track.split(/(?=<div class="plan[ "][^>]*data-i=")/).slice(1);
  const plans = blocks.map((b) => {
    const tag = strip((b.match(/<span class="plan-tag">([\s\S]*?)<\/span>/) || [])[1] || '');
    const k = tag || 'ABCDEFGHIJ'[+((b.match(/data-i="(\d+)"/) || [])[1] || 0)];
    const titleRaw = (b.match(/<span class="plan-title" hidden>([\s\S]*?)<\/span><div class="plan-head">/) || [])[1] || '';
    let pts = [...b.matchAll(/<div class="pr-name">([\s\S]*?)<\/div>[\s\S]*?<a class="pr-map" href="https:\/\/maps\.google\.com\/maps\?q=([^"]+)"/g)]
      .map((m) => ({ label: strip(m[1]), query: toQuery(m[2]) }));
    if (k === 'A' && itemLinks.length) pts = itemLinks;
    return {
      k,
      icon: (b.match(/data-icon="([^"]*)"/) || [])[1] || '',
      title: strip(titleRaw.replace(/<span class="ja-name">[\s\S]*?<\/span>/, '')),
      head: strip((b.match(/<div class="plan-head">([\s\S]*?)<\/div>/) || [])[1] || '').replace(/^[A-E]/, ''),
      pts,
    };
  });
  return Object.assign(base, { plans });
}

function extract() {
  const html = fs.readFileSync(SRC, 'utf8');
  const places = [];
  const slots = [];
  const dayPicks = {};  // 整天切換 .day-pick：{ <day>: [{ name, attr: 'when'|'bath', title, options: [{ id, ico, b, text }] }] }
  const slotIds = new Set();
  let order = 0;       // 行程表上的先後順序，地圖同一時間的地點依此排序
  let hotel = null;    // 前一晚住的飯店（最近一張「入住｜」卡片）

  /* 依天氣二選一的分頁 .branch（2026-11-13 起 Day 5、6 在主行程表）：地圖只畫預設那一邊（.branch-panel.is-current），
     其他分頁整塊拿掉；用 <div／</div> 計數找出分頁的結尾，巢狀的分頁一起處理 */
  const dropPanels = (h) => {
    const re = /<div class="branch-panel"(?![^>]*is-current)[^>]*>/g;
    let m;
    while ((m = re.exec(h))) {
      let depth = 0, end = -1;
      const tag = /<div\b|<\/div>/g;
      tag.lastIndex = m.index;
      let t;
      while ((t = tag.exec(h))) {
        depth += t[0] === '<div' ? 1 : -1;
        if (depth === 0) { end = tag.lastIndex; break; }
      }
      if (end < 0) throw new Error('.branch-panel 的 <div> 沒有對上');
      h = h.slice(0, m.index) + h.slice(end);
      re.lastIndex = m.index;
    }
    return h;
  };
  const sections = dropPanels(html).split(/<section class="day-section[^"]*" id="day-/).slice(1);

  for (const sec of sections) {
    const day = parseInt(sec, 10);
    const date = (sec.match(/data-date="([^"]+)"/) || [])[1] || '';
    const seen = new Set();

    // --- 時間軸項目 ---
    const items = sec.split(/<div class="timeline-item/).slice(1);

    /* 分頭行動（2026-11-05 起）：.lane（data-who="family"／"solo"）裡的項目屬於那一條線，
       地點帶上 who，地圖與 build-routes.js 才分得出兩條線。.lane 的結尾一定要有 <!-- /lane --> 標記
       （見 templates/itinerary-snippets.html），字串解析分不出巢狀的 </div> */
    const lanes = [];
    for (const m of sec.matchAll(/<div class="lane" data-who="(\w+)"/g)) {
      const end = sec.indexOf('<!-- /lane -->', m.index);
      const next = sec.indexOf('<div class="lane" data-who=', m.index + 1);
      if (end < 0 || (next >= 0 && next < end)) throw new Error('Day ' + day + ' 的 .lane（' + m[1] + '）沒有 <!-- /lane --> 結尾標記');
      lanes.push({ who: m[1], start: m.index, end });
    }
    const itemPos = [...sec.matchAll(/<div class="timeline-item/g)].map((m) => m.index);
    const whoOf = (i) => { const l = lanes.find((x) => itemPos[i] > x.start && itemPos[i] < x.end); return l ? l.who : undefined; };

    /* 整天切換 .day-pick（時間軸上方的大按鈕）：一般的控制卡片的 data-when，.dp-bath 控制 data-bath；
       兩種可以同時存在（1/9），條件同時生效。地點帶上條件（when: "13"、bath: "2"），地圖頁依選擇顯示 */
    const picks = [];
    for (const m of sec.matchAll(/<div class="day-pick([^"]*)"([^>]*)>([\s\S]*?)<\/div>/g)) {
      const options = [...m[3].matchAll(/<input type="radio" name="([^"]+)" id="([^"]+)"[^>]*>\s*<label[^>]*>([\s\S]*?)<\/label>/g)].map((o) => ({
        name: o[1], id: o[2],
        ico: strip((o[3].match(/<span class="dp-ico"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || ''),
        b: strip((o[3].match(/<b>([\s\S]*?)<\/b>/) || [])[1] || ''),
        text: strip((o[3].match(/<\/b>([\s\S]*?)(?:<small|<\/span>)/) || [])[1] || ''),
      }));
      if (!options.length) continue;
      picks.push({
        name: options[0].name, attr: /\bdp-bath\b/.test(m[1]) ? 'bath' : 'when',
        title: ((m[2].match(/aria-label="([^"]*)"/) || [])[1] || '').replace(/^\d+\/\d+\s*/, ''),
        options: options.map((o) => ({ id: o.id, ico: o.ico, b: o.b, text: o.text })),
      });
    }
    if (picks.length) dayPicks[day] = picks;
    const condOf = (item) => {
      const c = {};
      const when = (item.match(/^[^>]*\bdata-when="([^"]*)"/) || [])[1];
      const bath = (item.match(/^[^>]*\bdata-bath="([^"]*)"/) || [])[1];
      if (when) c.when = when;
      if (bath) c.bath = bath;
      return c;
    };
    const visible = (c, sel) => ['when', 'bath'].every((a) => !c[a] || !sel[a] || c[a].includes(sel[a]));
    // 每一種選擇的組合（沒有 .day-pick 的天就是一組空的）
    let combos = [{}];
    for (const pk of picks) {
      combos = [].concat(...combos.map((c) => pk.options.map((o, i) => Object.assign({}, c, { [pk.attr]: String(i + 1) }))));
    }

    /* 第 2 天起，每天都從前一晚住的飯店出發，地圖上標 0。
       當天第一張卡片就是「從飯店出發」的交通或退房時，順便標出發時間。
       有 .day-pick 的天，每個方案的第一張卡片不同，出發點各放一個並帶條件 */
    if (hotel) {
      const groups = new Map();
      for (const c of combos) {
        const first = items.find((it) => visible(condOf(it), c)) || '';
        const firstTime = strip((first.match(/<span class="tl-time">([^<]*)<\/span>/) || [])[1] || '');
        const firstTitle = strip((first.match(/<span class="tl-title">([\s\S]*?)<\/span>/) || [])[1] || '');
        const leaves = /^[^>]*\bis-move\b/.test(first) || /退房/.test(firstTitle);
        const k = firstTime + '|' + (leaves ? 1 : 0) + '|' + (c.bath || '');
        if (!groups.has(k)) groups.set(k, { time: firstTime, startTime: leaves ? firstTime : '', bath: c.bath, whens: [] });
        groups.get(k).whens.push(c.when);
      }
      // 不同溫泉選擇但出發時間一樣的併成一個
      const merged = new Map();
      for (const g of groups.values()) {
        const k = g.time + '|' + g.startTime + '|' + g.whens.join('');
        if (!merged.has(k)) merged.set(k, Object.assign({}, g, { baths: [] }));
        merged.get(k).baths.push(g.bath);
      }
      const count = (attr) => ((picks.find((pk) => pk.attr === attr) || {}).options || []).length;
      for (const g of merged.values()) {
        const p = {
          day, date, time: g.time, start: true, startTime: g.startTime,
          icon: '🏨', title: '出發｜' + hotel.name, ja: '', label: hotel.name,
          tag: '', kind: 'start', note: '前一晚住的飯店', query: hotel.query, order: order++,
        };
        if (g.whens[0] && g.whens.length < count('when')) p.when = g.whens.join('');
        if (g.baths[0] && g.baths.length < count('bath')) p.bath = g.baths.join('');
        places.push(p);
      }
    }

    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx].split('<div class="day-maps')[0];
      // 整天切換 .day-pick：每個方案的卡片都收，帶上條件（when／bath），地圖頁依選擇顯示
      const cond = condOf(item);
      const who = whoOf(idx);
      const isTransport = /^[^>]*\btransport\b/.test(item);

      // 標題後面可能接 .tl-tag／.tl-kind／.tl-plan，或直接收尾；
      // 少列一個就會把那個 span 的文字吃進標題裡
      const titleRaw = (item.match(/<span class="tl-title">([\s\S]*?)<\/span>\s*(?:<span class="tl-(?:tag|kind|plan)|<\/div>)/) || [])[1] || '';
      const ja = strip((titleRaw.match(/<span class="ja-name">([\s\S]*?)<\/span>/) || [])[1] || '');
      const title = strip(titleRaw.replace(/<span class="ja-name">[\s\S]*?<\/span>/, ''));

      const tagMatch = item.match(/<span class="tl-tag([^"]*)">([^<]*)<\/span>/);
      // 交通項目沒有 .tl-tag（那會和 .tl-kind 的「交通」重複顯示），改用分類標籤當後備
      const kindMatch = item.match(/<span class="tl-kind[^"]*">([^<]*)<\/span>/);
      const tag = tagMatch ? tagMatch[2].trim() : (kindMatch ? kindMatch[1].trim() : '');
      const isFixed = tagMatch ? /\bfixed\b/.test(tagMatch[1]) : false;

      const time = strip((item.match(/<span class="tl-time">([^<]*)<\/span>/) || [])[1] || '');
      const icon = strip((item.match(/<span class="tl-icon">([^<]*)<\/span>/) || [])[1] || '');
      const note = [...item.matchAll(/<p class="tl-note">([\s\S]*?)<\/p>/g)].map((m) => strip(m[1])).join(' ／ ');

      // 彈性行程：places 裡放方案 A 的地點，slots 裡放全部方案
      const isFlex = /^[^>]*\bis-flex\b/.test(item);
      let slot = isFlex ? 'd' + day + '-' + time.replace(':', '') : undefined;
      // 不同方案在同一個時間各有一張彈性卡時，代號加上條件才不會重複
      if (slot && slotIds.has(slot)) slot += (cond.bath ? '-b' + cond.bath : '') + (cond.when ? '-w' + cond.when : '');
      if (slot) slotIds.add(slot);
      const itemOrder = order++;

      for (const m of item.matchAll(MAP_LINK)) {
        const query = toQuery(m[1]);
        seen.add(query);
        places.push({
          day, date, time, icon, title, ja,
          label: strip(m[2]),
          tag,
          kind: isTransport ? 'transport' : (isFixed ? 'fixed' : 'spot'),
          note, query, order: itemOrder, slot,
        });
        if (who) places[places.length - 1].who = who;
        Object.assign(places[places.length - 1], cond);
        if (/^入住｜/.test(title)) hotel = { name: title.replace(/^入住｜/, ''), query };
      }
      if (isFlex) {
        const sl = extractSlot(item, Object.assign({ id: slot, day, date, time, order: itemOrder }, who ? { who } : {}, cond));
        // 沒有方案的彈性卡（例如「下午待排」「晚餐未定」）沒有地點，不放進 slots，地圖頁才不會讀到空的 plans
        if (sl.plans.length) slots.push(sl);
      }
    }

    // --- 只出現在「今日相關地圖」的地點 ---
    const dayMaps = sec.split('<div class="day-maps')[1] || '';
    for (const m of dayMaps.matchAll(/<a class="map-chip" href="https:\/\/maps\.google\.com\/maps\?q=([^"]+)"[^>]*>([^<]*)<\/a>/g)) {
      const query = decodeURIComponent(m[1]).replace(/\+/g, ' ');
      if (seen.has(query)) continue;
      seen.add(query);
      const text = strip(m[2]);
      places.push({
        day, date, time: '', icon: text.slice(0, 2).trim(), title: text, ja: '',
        label: text.replace(/^\S+\s*/, ''), tag: '', kind: 'spot', note: '', query, order: order++,
      });
    }
  }

  return { places, slots, dayPicks };
}

/* 繁體漢字 → 日文新字體。OSM 的日本資料用日文漢字，
   「有馬溫泉」查不到但「有馬温泉」查得到。 */
const ZH_TO_JA = {
  '溫': '温', '戶': '戸', '區': '区', '縣': '県', '觀': '観', '國': '国',
  '學': '学', '灣': '湾', '醫': '医', '藝': '芸', '櫻': '桜', '舊': '旧',
  '寶': '宝', '鐵': '鉄', '驛': '駅', '澤': '沢', '濱': '浜', '缽': '鉢',
  '龍': '竜', '藥': '薬', '橫': '横', '嶽': '岳', '團': '団', '廣': '広',
  '劍': '剣', '萬': '万', '歷': '歴', '澀': '渋', '祕': '秘', '眾': '衆',
};

const toJaKanji = (s) => s.replace(/[一-鿿]/g, (c) => ZH_TO_JA[c] || c);

/* 產生由精確到寬鬆的候選查詢字串 */
function queryVariants(query) {
  const out = [];
  const push = (s) => { s = (s || '').trim(); if (s && out.indexOf(s) === -1) out.push(s); };

  push(query);
  push(toJaKanji(query));

  // 去掉括號內的補充說明：「銀閣寺（慈照寺） 京都」→「銀閣寺 京都」
  const noParen = query.replace(/[（(][^）)]*[）)]/g, ' ').replace(/\s+/g, ' ');
  push(noParen);
  push(toJaKanji(noParen));

  // 取括號內的名稱：「美國村（アメリカ村） 大阪」→「アメリカ村 大阪」
  const inner = query.match(/[（(]([^）)]+)[）)]/);
  if (inner) {
    const tail = query.replace(/^.*[）)]/, '').trim();
    push((inner[1] + ' ' + tail).trim());
  }

  // 「新世界・通天閣 大阪」→ 取「・」後段
  if (query.indexOf('・') !== -1) {
    const parts = query.split(' ')[0].split('・');
    const tail = query.split(' ').slice(1).join(' ');
    parts.forEach((p) => { push((p + ' ' + tail).trim()); push(toJaKanji((p + ' ' + tail).trim())); });
  }

  return out;
}

async function geocodeOnce(q) {
  const url = 'https://nominatim.openstreetmap.org/search'
    + '?format=jsonv2&limit=1&countrycodes=jp&accept-language=ja'
    + '&q=' + encodeURIComponent(q);

  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const hits = await res.json();
  if (!hits.length) return null;
  return {
    lat: +(+hits[0].lat).toFixed(6),
    lon: +(+hits[0].lon).toFixed(6),
    osm: hits[0].display_name,
    geocodedQuery: q,
  };
}

async function geocode(query) {
  // 有手動指定就只用指定的，不再試其他變體
  if (QUERY_OVERRIDE[query]) return geocodeOnce(QUERY_OVERRIDE[query]);

  const variants = queryVariants(query);
  for (let i = 0; i < variants.length; i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, 1100)); // 每次請求都要守速率
    const hit = await geocodeOnce(variants[i]);
    if (hit) return hit;
  }
  return null;
}

/* 推薦景點：來自 data/attractions.json，與行程表地點分開呈現 */
function extractRecommended() {
  if (!fs.existsSync(RECO_SRC)) return [];
  const json = JSON.parse(fs.readFileSync(RECO_SRC, 'utf8'));
  return (json.attractions || []).map((a) => ({
    id: a.id,
    name: a.name,
    city: a.city,
    category: a.category || a.area || '',
    features: a.features || '',
    price: a.price || '',
    duration: a.duration || '',
    hours: a.hours || '',
    transport: a.transport || '',
    link: a.link || '',
    tags: a.tags || [],
    // 加上城市可大幅提高 Nominatim 命中率（「清水寺」全日本不只一間）
    query: a.name + ' ' + a.city,
  }));
}

(async () => {
  const { places, slots, dayPicks } = extract();
  const recommended = extractRecommended();
  const planPts = [].concat(...slots.map((s) => [].concat(...s.plans.map((p) => p.pts))));
  const planCoords = fs.existsSync(PLAN_COORDS) ? JSON.parse(fs.readFileSync(PLAN_COORDS, 'utf8')).coords || {} : {};
  console.log('行程表地點 ' + places.length + ' 個，彈性行程 ' + slots.length + ' 組（方案地點 ' + planPts.length
    + ' 個），推薦景點 ' + recommended.length + ' 個\n');

  // 沿用既有座標，避免重複請求：先讀其他趟、最後讀這一趟（這一趟的值優先）
  let cache = {};
  const prevFiles = TRIPS.list().filter((id) => id !== TRIP.id)
    .map((id) => path.join(TRIPS.paths(id).mapDir, 'places.json')).concat(OUT);
  for (const file of REFRESH ? [] : prevFiles.filter((f) => fs.existsSync(f))) {
    const prev = JSON.parse(fs.readFileSync(file, 'utf8'));
    const prevPts = [].concat(...(prev.slots || []).map((s) => [].concat(...s.plans.map((p) => p.pts))));
    for (const p of (prev.places || []).concat(prev.recommended || [], prevPts)) {
      if (p.lat != null) cache[p.query] = { lat: p.lat, lon: p.lon, osm: p.osm, geocodedQuery: p.geocodedQuery };
    }
    // 上次查不到的也記下來，不要每次重試（別趟查到過座標的不要蓋掉）
    for (const q of prev.unresolved || []) if (!cache[q]) cache[q] = null;
  }

  const all = places.concat(recommended, planPts);
  const uniq = [...new Set(all.map((p) => p.query))];
  const coords = {};
  const unresolved = [];
  let hit = 0, miss = 0, cached = 0;

  for (const q of uniq) {
    if (FIXED_COORDS[q]) { coords[q] = FIXED_COORDS[q]; cached++; continue; }
    if (planCoords[q]) {
      const c = planCoords[q];
      coords[q] = { lat: c.lat, lon: c.lon, osm: c.src, geocodedQuery: 'data/plan-coords.json' };
      cached++;
      continue;
    }
    // QUERY_OVERRIDE 改過的地點，舊座標是用舊查詢字串查的，要重查
    // 上次查不到（null）的，加了 override 之後也要重查
    if (QUERY_OVERRIDE[q] && (cache[q] === null || (cache[q] && cache[q].geocodedQuery !== QUERY_OVERRIDE[q]))) delete cache[q];
    if (Object.prototype.hasOwnProperty.call(cache, q)) {
      cached++;
      if (cache[q]) coords[q] = cache[q]; else unresolved.push(q);
      continue;
    }
    try {
      await new Promise((r) => setTimeout(r, 1100)); // 遵守 Nominatim 每秒 1 次
      const c = await geocode(q);
      if (c) {
        coords[q] = c; hit++; console.log('  ✓ ' + q + '  →  ' + c.lat + ', ' + c.lon);
        // 方案地點多半是店家；Nominatim 查店名常常查錯，提醒改填食べログ座標
        if (planPts.some((p) => p.query === q) && !places.some((p) => p.query === q)) {
          console.log('    ⚠ 這是彈性方案的地點，請確認座標；店家請改填 data/plan-coords.json（食べログ地圖頁）');
        }
      }
      else { miss++; unresolved.push(q); console.log('  ✗ 查無座標  ' + q); }
    } catch (e) {
      miss++;
      unresolved.push(q);
      console.log('  ✗ ' + q + '  (' + e.message + ')');
    }
  }

  for (const p of all) Object.assign(p, coords[p.query] || {});

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(Object.assign({
    generatedAt: new Date().toISOString().slice(0, 10),
    source: rel(SRC),
    recommendedSource: rel(RECO_SRC),
    attribution: '© OpenStreetMap contributors — 座標由 Nominatim 查詢',
  }, Object.keys(dayPicks).length ? { dayPicks } : {}, {
    places,
    slots,
    recommended: recommended.filter((r) => r.lat != null),
    unresolved,
  }), null, 2) + '\n', 'utf8');

  console.log('\n新查 ' + hit + ' / 沿用快取 ' + cached + ' / 查無座標 ' + miss);
  const noPts = planPts.filter((p) => p.lat == null);
  if (noPts.length) console.log('⚠ 彈性方案地點沒有座標：' + noPts.map((p) => p.query).join('、'));
  console.log('行程表地點 ' + places.filter((p) => p.lat != null).length + '/' + places.length
            + '，推薦景點 ' + recommended.filter((r) => r.lat != null).length + '/' + recommended.length);
  console.log('已寫入 ' + rel(OUT));

  /* 地點座標變了，依交通方式畫的路線也要跟著重算（沒變的路段會沿用，不會重打 API） */
  console.log('\n— 更新移動路線 —');
  const r = require('child_process').spawnSync(process.execPath,
    [path.join(__dirname, 'build-routes.js'), '--trip', TRIP.id].concat(REFRESH ? ['--refresh'] : []),
    { stdio: 'inherit' });
  if (r.status !== 0) {
    console.log('⚠ 路線沒有更新成功（places.json 已寫入）。可稍後單獨執行 node scripts/build-routes.js --trip ' + TRIP.id);
  }
})();
