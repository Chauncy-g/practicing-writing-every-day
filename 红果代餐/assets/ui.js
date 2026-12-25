/* 红果代餐 —— 图标、弹层、提示、外部跳转 */
(function () {
  'use strict';

  /* 原创「红色果实」图标：圆润红果 + 双叶 + 顶部小柄，纯 SVG，不使用任何官方标识 */
  var FRUIT_SVG =
    '<svg class="fruit" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<circle cx="60" cy="67" r="40" fill="#C63C2F"/>' +
    '<circle cx="47" cy="54" r="14" fill="#FFFFFF" opacity=".28"/>' +
    '<circle cx="79" cy="82" r="5" fill="#FFFFFF" opacity=".18"/>' +
    '<path d="M60 30 C59 20 61 14 62 9" stroke="#6B3A2E" stroke-width="6" stroke-linecap="round" fill="none"/>' +
    '<path d="M62 34 C70 16 90 10 104 12 C98 28 82 40 62 34 Z" fill="#3E8E64"/>' +
    '<path d="M62 34 C56 20 44 14 32 16 C38 28 48 38 62 34 Z" fill="#57A978"/>' +
    '</svg>';

  var ICONS = {
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17.5 19.5 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.8v14.4L20 12z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4.4" height="15" rx="1.6" fill="currentColor"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.6" fill="currentColor"/></svg>',
    stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="5.5" width="13" height="13" rx="3" fill="currentColor"/></svg>',
    brush: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.6 3.2c1.2 1.2 1.2 3 0 4.2l-7.2 7.2-4.2-4.2L15.4 3.2c1.2-1.2 3-1.2 4.2 0z" fill="currentColor"/><path d="M7.6 11.4 5.2 17.6c-.3.9-1 1.6-2 2.2 2.6.9 5.4.2 7-1.4 1-1 1.4-2.2 1-3.2z" fill="currentColor" opacity=".55"/></svg>',
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16M4 12h16M4 17.5h10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>',
    bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.6L4 16.2h16L18 12.6V9a6 6 0 0 0-6-6z" fill="currentColor"/><path d="M9.6 19a2.6 2.6 0 0 0 4.8 0" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.2c2.6-.6 5.2 0 8 2 2.8-2 5.4-2.6 8-2v13c-2.6-.6-5.2 0-8 2-2.8-2-5.4-2.6-8-2z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 7.2v12.6" stroke="currentColor" stroke-width="2.2"/></svg>',
    chart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M7.5 16.5v-5M12 16.5V7M16.5 16.5v-7.5" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2z" fill="currentColor"/><path d="M19 12c0-.5 0-1-.1-1.5l2-1.6-2-3.4-2.4 1a8.4 8.4 0 0 0-2.6-1.5L13.5 2.6h-3L10 5a8.4 8.4 0 0 0-2.6 1.5l-2.4-1-2 3.4 2 1.6a9.6 9.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-1A8.4 8.4 0 0 0 10 19l.5 2.4h3l.5-2.4a8.4 8.4 0 0 0 2.6-1.5l2.4 1 2-3.4-2-1.6c.1-.5.1-1 .1-1.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.2L16.6 4.4a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8L8.2 18.8z" fill="currentColor"/><path d="M14.6 6.4l3 3" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    playSm: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
    arrow: '<span class="arr" aria-hidden="true">›</span>'
  };

  /* 成就徽章图标（三个原创小徽章） */
  var MEDALS = {
    sprout: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#C63C2F"/><circle cx="32" cy="32" r="25" fill="#E05A4B"/><path d="M32 46V28" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><path d="M32 30c-2-9-10-12-16-9 3 7 9 11 16 9z" fill="#fff"/><path d="M32 30c2-9 10-12 16-9-3 7-9 11-16 9z" fill="#FFE8C9"/></svg>',
    brush: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#C63C2F"/><circle cx="32" cy="32" r="25" fill="#E05A4B"/><path d="M40.5 15.5l7.8 7.8-17.6 17.6-7.8-7.8z" fill="#fff"/><path d="M22.9 33.1l-4.6 11.6c5.6 1 10.6-.6 12.6-4.8z" fill="#FFE8C9"/></svg>',
    clock: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#C63C2F"/><circle cx="32" cy="32" r="25" fill="#E05A4B"/><circle cx="32" cy="32" r="17" fill="none" stroke="#fff" stroke-width="3.6"/><path d="M32 22v10l7 5" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>'
  };

  /* ---------- 提示 ---------- */
  var toastTimer = null;
  function toast(msg, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, ms || 3200);
  }

  /* ---------- 弹层 ---------- */
  function closeOverlay() {
    var root = document.getElementById('overlayRoot');
    if (root) root.innerHTML = '';
    document.body.style.overflow = '';
  }

  /* opts: { title, html, actions:[{label,cls,onClick}], center:true } */
  function sheet(opts) {
    var root = document.getElementById('overlayRoot');
    if (!root) return;
    var acts = (opts.actions || []).map(function (a, i) {
      return '<button type="button" class="btn ' + (a.cls || 'btn-primary') + '" data-act="' + i + '">' + a.label + '</button>';
    }).join('');
    root.innerHTML =
      '<div class="overlay" data-overlay="1">' +
        '<div class="sheet' + (opts.center ? ' sheet-center' : '') + '" role="dialog" aria-modal="true">' +
          (opts.title ? '<h2>' + opts.title + '</h2>' : '') +
          (opts.html || '') +
          (acts ? '<div class="sheet-acts' + (opts.actions.length === 2 ? ' row2' : '') + '">' + acts + '</div>' : '') +
        '</div>' +
      '</div>';
    document.body.style.overflow = 'hidden';
    var ov = root.querySelector('.overlay');
    ov.addEventListener('click', function (e) {
      if (e.target === ov) { closeOverlay(); if (opts.onClose) opts.onClose(); return; }
      var btn = e.target.closest ? e.target.closest('[data-act]') : null;
      if (btn) {
        closeOverlay(); // 先关闭，再执行动作（动作里可能重绘页面或再开新层）
        var a = opts.actions[Number(btn.getAttribute('data-act'))];
        if (a && a.onClick) a.onClick();
      }
    });
    // 焦点放入第一个按钮或弹层
    var first = root.querySelector('.btn');
    if (first) first.focus();
  }

  /* 成就鼓励弹窗（可连续弹出多个） */
  function showAchievements(list, onAllDone) {
    if (!list || !list.length) { if (onAllDone) onAllDone(); return; }
    var a = list[0];
    var rest = list.slice(1);
    var medal = a.id === 'first' ? MEDALS.sprout : (a.name.indexOf('累计') === 0 || a.name.indexOf('连续 3') === 0 || a.name.indexOf('连续 7') === 0 || a.name.indexOf('连续 30') === 0) ? MEDALS.clock : MEDALS.brush;
    if (a.id === 'first' || a.id === 'streak3' || a.id === 'streak30') medal = MEDALS.sprout;
    else if (a.id === 'streak7') medal = MEDALS.brush;
    sheet({
      center: true,
      html:
        '<div class="ach-medal">' + medal + '</div>' +
        '<div class="ach-title">解锁成就</div>' +
        '<div class="ach-name">' + escHtml(a.name) + '</div>' +
        '<p class="ach-msg">' + escHtml(a.msg) + '</p>',
      actions: [{
        label: rest.length ? '太好了，下一个' : '太好了',
        cls: 'btn-primary',
        onClick: function () {
          if (rest.length) { setTimeout(function () { showAchievements(rest, onAllDone); }, 60); }
          else if (onAllDone) setTimeout(onAllDone, 60);
        }
      }]
    });
  }

  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- 通知权限 ---------- */
  function notifySupported() { return typeof window.Notification !== 'undefined'; }
  function askNotify() {
    if (!notifySupported()) return Promise.reject(new Error('unsupported'));
    if (Notification.permission === 'granted') return Promise.resolve('granted');
    if (Notification.permission === 'denied') return Promise.resolve('denied');
    return Notification.requestPermission();
  }
  function showLocalNotify(title, body) {
    if (!notifySupported() || Notification.permission !== 'granted') return Promise.resolve(false);
    // 注册 service worker 以便部分安卓浏览器显示通知
    return new Promise(function (resolve) {
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(function (reg) {
            try {
              reg.showNotification(title, {
                body: body, icon: './icons/icon-192.png', badge: './icons/icon-192.png',
                tag: 'hongguo-remind', renotify: true
              });
              resolve(true);
            } catch (e) { fallback(); }
          }).catch(fallback);
        } else fallback();
      } catch (e) { fallback(); }
      function fallback() {
        try { new Notification(title, { body: body, icon: './icons/icon-192.png' }); resolve(true); }
        catch (e) { resolve(false); }
      }
    });
  }

  /* ---------- 外部跳转（全部带失败降级，不卡死） ---------- */
  function openExternal(url, onFail) {
    var done = false;
    function fail() { if (!done) { done = true; if (onFail) onFail(); } }
    try {
      var a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) { fail(); return; }
  }

  /* 尝试唤起 iPad 掌上碑帖：先试 URL Scheme，超时未离开页面则提示（只提示一次，不卡死） */
  function openBeitie(onFail) {
    var left = false;
    function onVis() { if (document.hidden) left = true; }
    document.addEventListener('visibilitychange', onVis);
    try {
      window.location.href = 'beitie://';
    } catch (e) {
      document.removeEventListener('visibilitychange', onVis);
      onFail();
      return;
    }
    setTimeout(function () {
      document.removeEventListener('visibilitychange', onVis);
      if (!left) onFail();
    }, 1800);
  }

  window.UI = {
    FRUIT_SVG: FRUIT_SVG,
    ICONS: ICONS,
    MEDALS: MEDALS,
    toast: toast,
    sheet: sheet,
    closeOverlay: closeOverlay,
    showAchievements: showAchievements,
    escHtml: escHtml,
    askNotify: askNotify,
    notifySupported: notifySupported,
    showLocalNotify: showLocalNotify,
    openExternal: openExternal,
    openBeitie: openBeitie
  };
})();
