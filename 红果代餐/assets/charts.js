/* 红果代餐 —— 纯 SVG 图表（无第三方库，离线可用） */
(function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 最近 7 天柱状图：每天练字分钟数 */
  function barChart(days) {
    var W = 340, H = 196, padT = 26, padB = 46, padL = 6, padR = 6;
    var plotH = H - padT - padB;
    var max = 0;
    days.forEach(function (d) { if (d.minutes > max) max = d.minutes; });
    var top = Math.max(10, Math.ceil(max / 10) * 10);
    var slot = (W - padL - padR) / days.length;
    var barW = Math.min(30, slot * 0.62);
    var out = '<svg class="svg-chart" viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="最近 7 天练字时长柱状图">';
    // 基线
    out += '<line x1="' + padL + '" y1="' + (H - padB) + '" x2="' + (W - padR) + '" y2="' + (H - padB) + '" stroke="#E2D6C2" stroke-width="1.5"/>';
    days.forEach(function (d, i) {
      var cx = padL + slot * i + slot / 2;
      var h = d.minutes > 0 ? Math.max(6, (d.minutes / top) * plotH) : 4;
      var y = H - padB - h;
      var isToday = i === days.length - 1;
      // 注意：SVG 里的类名不能叫 "bar"，否则会命中 HTML 布局的 .bar{flex:1} 被拉宽
      var fill = d.minutes > 0 ? (isToday ? '#A62D22' : '#C63C2F') : '#E7DCCB';
      out += '<rect class="chart-bar' + (isToday ? ' is-today' : '') + (d.minutes > 0 ? '' : ' is-zero') + '" x="' + (cx - barW / 2).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="6" fill="' + fill + '"/>';
      var val = d.minutes > 0 ? d.minutes : '0';
      var vCls = d.minutes > 0 ? 'chart-val' : 'chart-val is-zero';
      // 数值（避免与柱顶重叠：放在柱顶上方）
      out += '<text class="' + vCls + '" x="' + cx.toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="800" fill="' + (d.minutes > 0 ? '#211D1B' : '#B7AB9B') + '">' + val + '</text>';
      var wk = isToday ? '今天' : ('周' + window.DB.weekday(d.date));
      var dayNum = window.DB.parseYmd(d.date).getDate() + '日';
      out += '<text class="lbl" x="' + cx.toFixed(1) + '" y="' + (H - padB + 15) + '" text-anchor="middle" font-size="11.5" fill="' + (isToday ? '#C63C2F' : '#4E4640') + '" font-weight="' + (isToday ? '800' : '600') + '">' + esc(wk) + '</text>';
      out += '<text x="' + cx.toFixed(1) + '" y="' + (H - padB + 29) + '" text-anchor="middle" font-size="10" fill="#A99D8C">' + dayNum + '</text>';
    });
    // 单位提示
    out += '<text x="' + padL + '" y="12" font-size="11" fill="#7C726A">分钟</text>';
    out += '</svg>';
    return out;
  }

  /* 最近 30 天热力图：10 列 × 3 行 */
  var FRUIT = '<svg class="fruit" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<circle cx="60" cy="67" r="40" fill="#C63C2F"/><circle cx="47" cy="54" r="14" fill="#fff" opacity=".28"/>' +
    '<path d="M60 30 C59 20 61 14 62 9" stroke="#6B3A2E" stroke-width="6" stroke-linecap="round" fill="none"/>' +
    '<path d="M62 34 C70 16 90 10 104 12 C98 28 82 40 62 34 Z" fill="#3E8E64"/>' +
    '<path d="M62 34 C56 20 44 14 32 16 C38 28 48 38 62 34 Z" fill="#57A978"/></svg>';
  function heatmap(days) {
    function level(m) {
      if (m <= 0) return 'lv0';
      if (m < 10) return 'lv1';
      if (m < 20) return 'lv2';
      if (m < 40) return 'lv3';
      return 'lv4';
    }
    var out = '<div class="heatmap" role="list" aria-label="最近 30 天练字热力图">';
    days.forEach(function (d, i) {
      var lv = level(d.minutes);
      var isToday = i === days.length - 1;
      var tip = window.DB.fmtDate(d.date) + '：' + (d.minutes > 0 ? d.minutes + ' 分钟' : '未打卡');
      // 空格子显示日期数字，方便对照；有打卡的格子显示红果
      out += '<div class="hm-cell ' + lv + (isToday ? ' today' : '') + '" role="listitem" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' +
        (d.minutes > 0 ? window.Charts.fruitSvg : '<span class="d">' + window.DB.parseYmd(d.date).getDate() + '</span>') +
        '</div>';
    });
    out += '</div>';
    out += '<div class="hm-legend">少<span class="sw" style="background:#EFE6D6"></span><span class="sw" style="background:#F8D6CE"></span><span class="sw" style="background:#EE9F91"></span><span class="sw" style="background:#D9584A"></span><span class="sw" style="background:#C63C2F"></span>多</div>';
    return out;
  }

  /* 打卡日历：有打卡的日期用红果标记 */
  function calendar(state, year, month, fruitSvg) {
    var doneSet = window.DB.minutesByDate(state);
    var m = window.DB.monthDays(state, year, month, doneSet);
    var out = '<div class="cal-grid" role="grid" aria-label="打卡日历">';
    ['日', '一', '二', '三', '四', '五', '六'].forEach(function (w) {
      out += '<div class="cal-wd">' + w + '</div>';
    });
    for (var i = 0; i < m.offset; i++) out += '<div class="cal-day empty"></div>';
    m.days.forEach(function (d) {
      var cls = 'cal-day' + (d.done ? ' done' : '') + (d.isToday ? ' today' : '');
      var label = window.DB.fmtDate(d.date) + (d.done ? '，已打卡 ' + doneSet[d.date] + ' 分钟' : '，未打卡');
      out += '<div class="' + cls + '" role="gridcell" aria-label="' + esc(label) + '">';
      out += '<span class="n">' + d.day + '</span>';
      if (d.done) out += fruitSvg;
      out += '</div>';
    });
    out += '</div>';
    return out;
  }

  /* 累计时长进度条 */
  function progress(minutes, targetMinutes) {
    var pct = Math.min(100, (minutes / targetMinutes) * 100);
    return '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="' + targetMinutes + '" aria-valuenow="' + minutes + '">' +
      '<i style="width:' + pct.toFixed(1) + '%"></i></div>';
  }

  window.Charts = { barChart: barChart, heatmap: heatmap, calendar: calendar, progress: progress, esc: esc, fruitSvg: FRUIT };
})();
