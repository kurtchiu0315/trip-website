/* 2027 年 1 月這趟（1/7～1/17，11 天 10 夜，2 人）的設定。
 * 這趟各頁共用的程式（docs/assets/*.js）靠 window.TRIP 分辨是哪一趟。
 */
window.TRIP = {
  id: '2027-01',
  name: '北陸・京阪奈 冬季之旅 2027',
  /* localStorage 的 key 前面加上這趟的 id：記帳、勾選、地圖方案各趟分開存 */
  key: function (k) { return '2027-01:' + k; }
};
