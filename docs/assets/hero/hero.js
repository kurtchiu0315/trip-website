/* 由 scripts/fetch-hero-photos.js 產生，請勿手動編輯 */
/* 照片來源：Wikimedia Commons，皆為自由授權、近五年拍攝，作者與授權標示於頁首下方 */
(function (global) {
  'use strict';

  var PHOTOS = [
    {
      "file": "kenrokuen.jpg",
      "caption": "兼六園 雪吊",
      "author": "Winniepix",
      "license": "CC BY 2.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Kenrokuen_Garden,_Kanazawa_(53621201294).jpg"
    },
    {
      "file": "higashi-chaya.jpg",
      "caption": "東茶屋街",
      "author": "lumoplank",
      "license": "CC0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Kanazawa_-_Kanazawa769.jpg"
    },
    {
      "file": "shirakawago.jpg",
      "caption": "白川鄉 合掌村 冬",
      "author": "Raita Futo from Tokyo, Japan",
      "license": "CC BY 2.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Shirakawa_Village_observation_point_(51815556258).jpg"
    },
    {
      "file": "amaharashi.jpg",
      "caption": "雨晴海岸",
      "author": "Smiley.toerist",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Amaharashi_coast_2024_3.jpg"
    },
    {
      "file": "kinkakuji.jpg",
      "caption": "金閣寺",
      "author": "Nacaru",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Golden_Pavilion_Kinkaku-ji_2024.jpg"
    },
    {
      "file": "arashiyama.jpg",
      "caption": "嵐山 竹林小徑",
      "author": "Jakub Hałun",
      "license": "CC BY 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sagano_Bamboo_forest,_Kyoto,_20240818_1730_4584.jpg"
    },
    {
      "file": "kiyomizudera.jpg",
      "caption": "清水寺",
      "author": "掬茶",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Kiyomizu-dera_at_sunset_20260922.jpg"
    },
    {
      "file": "fushimi-inari.jpg",
      "caption": "伏見稻荷大社 千本鳥居",
      "author": "lumoplank",
      "license": "CC0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Fushimi_Inari_Taisha-_Part_II_-_FushimiInari243.jpg"
    },
    {
      "file": "dotonbori.jpg",
      "caption": "道頓堀",
      "author": "Sakai Yayoi",
      "license": "CC0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:Osaka_Dotonbori_yoru_01.jpg"
    },
    {
      "file": "todaiji.jpg",
      "caption": "東大寺",
      "author": "Dick Thomas Johnson",
      "license": "CC BY 2.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:In_front_of_T%C5%8Ddaiji_Great_Buddha_Hall,_Nara_-_Apr_24,_2022.jpg"
    },
    {
      "file": "harukas.jpg",
      "caption": "阿倍野 HARUKAS",
      "author": "Laitche",
      "license": "CC BY-SA 4.0",
      "sourceUrl": "https://commons.wikimedia.org/wiki/File:View_of_Abeno_Harukas_and_Shitenn%C5%8D-ji_five-storied_pagoda_at_dusk,_January_2024_(clone_version)_-_9978.jpg"
    }
  ];

  /* base 是 hero 圖片資料夾相對於目前頁面的路徑，例如 '../assets/hero/' */
  global.applyHero = function (base) {
    var host = document.querySelector('[data-hero]');
    if (!host || !PHOTOS.length) return;

    var pick = PHOTOS[Math.floor(Math.random() * PHOTOS.length)];

    var img = document.createElement('img');
    img.className = 'hero-img';
    img.alt = '';            // 純裝飾，讀螢幕軟體略過
    img.decoding = 'async';
    img.src = base + pick.file;
    // 圖還沒載完前先不顯示，避免閃一下未套用樣式的畫面
    img.addEventListener('load', function () { img.classList.add('is-loaded'); });

    var credit = document.createElement('a');
    credit.className = 'hero-credit';
    credit.href = pick.sourceUrl;
    credit.target = '_blank';
    credit.rel = 'noopener';
    credit.textContent = pick.caption + '｜' + pick.author + '／' + pick.license;

    host.insertBefore(img, host.firstChild);
    host.appendChild(credit);
  };

  global.HERO_PHOTOS = PHOTOS;
})(window);
