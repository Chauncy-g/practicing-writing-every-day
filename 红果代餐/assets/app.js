/* 红果代餐 —— 路由、启动、提醒调度与 Service Worker 注册 */
(function () {
  'use strict';
  var DB = window.DB, UI = window.UI, V = window.Views;

  var App = {
    state: null,
    current: 'home',
    pendingNote: '',
    toast: UI.toast
  };

  function parseHash() {
    var h = (location.hash || '#/home').replace(/^#\/?/, '');
    var qIdx = h.indexOf('?');
    var route = qIdx >= 0 ? h.slice(0, qIdx) : h;
    var params = new URLSearchParams(qIdx >= 0 ? h.slice(qIdx + 1) : '');
    if (!route) route = 'home';
    return { route: route, params: params };
  }

  function go(hash) {
    if (location.hash === hash) { render(); return; }
    location.hash = hash;
  }
  App.go = go;

  function render() {
    var app = document.getElementById('app');
    if (!app) return;
    V.stopTimerTick();
    // 每次进入页面都从本地存储重读一次：其他标签页或外部修改后也能看到最新数据
    try { App.state = DB.load(); } catch (e) {}
    var r = parseHash();
    App.current = r.route;
    var state = App.state;
    if (r.route === 'home') {
      V.renderHome(app, state);
    } else if (r.route === 'prepare') {
      V.renderPrepare(app, state, r.params);
    } else if (r.route === 'method') {
      V.renderMethod(app, state, r.params);
    } else if (r.route === 'timer' || r.route === 'practice') {
      V.renderTimer(app, state, r.params);
    } else if (r.route === 'stats') {
      V.renderStats(app, state);
    } else if (r.route === 'settings') {
      V.renderSettings(app, state);
    } else {
      go('#/home');
      return;
    }
    app.classList.remove('page-enter');
    void app.offsetWidth;
    app.classList.add('page-enter');
    window.scrollTo(0, 0);
  }
  App.refresh = render;

  /* ---------- 每日提醒调度（本地，无需服务器） ---------- */
  var TITLE = '别刷短剧了，今天练字了吗？';
  function checkReminder() {
    var s = App.state.settings;
    if (!s.notifyEnabled) return;
    var now = new Date();
    var hhmm = (now.getHours() < 10 ? '0' : '') + now.getHours() + ':' + (now.getMinutes() < 10 ? '0' : '') + now.getMinutes();
    var today = DB.today();
    if (hhmm >= (s.remindTime || '20:00') && s.lastNotifiedDate !== today) {
      s.lastNotifiedDate = today;
      DB.save(App.state);
      UI.showLocalNotify('红果代餐', TITLE);
    }
  }

  /* ---------- 启动 ---------- */
  function boot() {
    App.state = DB.load();

    // 计时状态存在 localStorage 里：刷新/重启后自动接着计时，不会丢

    var btnHome = document.getElementById('btnHome');
    var btnSettings = document.getElementById('btnSettings');
    if (btnHome) btnHome.addEventListener('click', function () { go('#/home'); });
    if (btnSettings) btnSettings.addEventListener('click', function () { go('#/settings'); });

    window.addEventListener('hashchange', render);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        // 回来时如果还在计时页，确保计时在跑
        if (App.current === 'timer' && App.state.timer && App.state.timer.running) {
          var face = document.getElementById('timerFace');
          if (face) face.textContent = DB.hms(DB.elapsedMs(App.state.timer));
        }
        checkReminder();
      }
    });

    render();
    checkReminder();
    setInterval(checkReminder, 20000);

    // 可安装提示（可选）
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      App.deferredPrompt = e;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* Service Worker：离线可用 */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* 忽略：file:// 下不可用 */ });
    });
  }

  window.App = App;
})();
