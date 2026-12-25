/* 红果代餐 —— 各页面渲染 */
(function () {
  'use strict';
  var DB = window.DB, UI = window.UI, I = UI.ICONS, esc = UI.escHtml;

  var CHECK_ITEMS = [
    { id: 'bi',    label: '笔墨纸砚' },
    { id: 'felt',  label: '毛毡/垫纸' },
    { id: 'weight',label: '镇纸' },
    { id: 'water', label: '清水' },
    { id: 'book',  label: '字帖' },
    { id: 'light', label: '光线合适' },
    { id: 'sit',   label: '坐姿端正' },
    { id: 'mute',  label: '手机静音' }
  ];

  var QUOTES = [
    '刷一集短剧的时间，够写一页字了。',
    '不用写得多好，坐下来，写两行就算赢。',
    '字是慢慢养出来的，今天也写一页吧。'
  ];

  function head(title, sub) {
    return '<div class="page-head"><h1>' + title + '</h1>' + (sub ? '<span class="sub">' + sub + '</span>' : '') + '</div>';
  }

  /* ============ 首页 ============ */
  function renderHome(app, state) {
    var todayM = DB.todayMinutes(state);
    var done = todayM > 0;
    var st = DB.streak(state);
    var now = new Date();
    var dateStr = (now.getMonth() + 1) + '月' + now.getDate() + '日 星期' + DB.weekday(DB.today());

    var html = '';
    html += '<section class="hero">' +
      UI.FRUIT_SVG +
      '<h1 class="hero-q">别刷短剧了，<br>今天<span class="hl">练字</span>了吗？</h1>' +
      '<div class="hero-date">' + dateStr + '</div>' +
      '</section>';

    html += '<section class="status-row" aria-label="今日状态">' +
      '<div class="status-card"><div class="k">今日打卡</div><div class="v ' + (done ? 'done' : 'todo') + '">' + (done ? '已打卡 ✓' : '还没练') + '</div></div>' +
      '<div class="status-card"><div class="k">今日练字</div><div class="v">' + todayM + '<small> 分钟</small></div></div>' +
      '<div class="status-card"><div class="k">连续打卡</div><div class="v">' + st + '<small> 天</small></div></div>' +
      '</section>';

    if (done) {
      html += '<div class="card" style="margin-top:12px">' +
        '<div class="great">今天已练字 ' + todayM + ' 分钟，真不错。</div>' +
        '<div class="muted" style="margin-top:6px">又坚持一天，手会越来越稳。</div>' +
        '</div>';
    } else {
      html += '<div class="notice" style="margin-top:12px">' +
        I.bell +
        '<span>刷一集短剧的时间，够写一页字了。</span>' +
        '</div>';
    }

    html += '<div class="home-actions">' +
      '<button type="button" class="btn btn-primary btn-xl" data-go="practice">' + I.brush + '<span>开始练字</span></button>' +
      '<div class="row2">' +
        '<button type="button" class="btn btn-secondary" data-go="prepare">' + I.list + '<span>练字前准备</span></button>' +
        '<button type="button" class="btn btn-secondary" data-go="method">' + I.book + '<span>练字方法</span></button>' +
      '</div>' +
      '<button type="button" class="btn btn-secondary" data-go="stats">' + I.chart + '<span>查看打卡图表</span>' + I.arrow + '</button>' +
      '</div>';

    html += '<p class="quote">' + QUOTES[(new Date().getDate()) % QUOTES.length] + '</p>';

    app.innerHTML = html;

    app.querySelectorAll('[data-go]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var r = btn.getAttribute('data-go');
        if (r === 'practice') {
          // 首页「开始练字」→ 先过准备清单，准备齐了才开始计时
          window.App.go('#/prepare?next=1');
        } else {
          window.App.go('#/' + r);
        }
      });
    });
  }

  /* ============ 准备清单 ============ */
  function renderPrepare(app, state, params) {
    var next = params.get('next') === '1';
    var allDone = CHECK_ITEMS.every(function (c) { return state.checklist[c.id]; });

    var html = head('练字前准备', '先备齐，再动笔');
    html += '<p class="muted" style="margin:-6px 0 12px">' + (allDone ? '都准备好了，心也静了，可以开始了。' : '准备齐了再开始，心更静。') + '</p>';
    html += '<ul class="check-list" id="checkList">';
    CHECK_ITEMS.forEach(function (c) {
      var on = !!state.checklist[c.id];
      html += '<li><button type="button" class="check-item" role="checkbox" aria-checked="' + (on ? 'true' : 'false') + '" data-id="' + c.id + '">' +
        '<span class="box">' + I.check + '</span><span class="txt">' + c.label + '</span></button></li>';
    });
    html += '</ul>';

    html += '<div class="card" style="margin-top:14px">' +
      '<div class="timer-btns">' +
        '<button type="button" class="btn btn-primary" id="btnReady"' + (allDone ? '' : ' disabled') + '>' +
          (next ? '准备好了，开始计时' : '准备好了，去计时') + '</button>' +
        '<div class="row2">' +
          '<button type="button" class="btn btn-ghost btn-sm" id="btnAll">一键全选</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="btnReset">重置</button>' +
        '</div>' +
      '</div>' +
      '</div>';

    app.innerHTML = html;

    function update() {
      var ok = CHECK_ITEMS.every(function (c) { return state.checklist[c.id]; });
      var btn = document.getElementById('btnReady');
      if (btn) {
        btn.disabled = !ok;
        btn.textContent = next ? '准备好了，开始计时' : '准备好了，去计时';
      }
      var hint = app.querySelector('.muted');
      if (hint) hint.textContent = ok ? '都准备好了，心也静了，可以开始了。' : '准备齐了再开始，心更静。';
      DB.save(state);
    }

    app.querySelectorAll('.check-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-id');
        var cur = btn.getAttribute('aria-checked') === 'true';
        btn.setAttribute('aria-checked', cur ? 'false' : 'true');
        if (cur) delete state.checklist[id]; else state.checklist[id] = true;
        update();
      });
    });
    document.getElementById('btnAll').addEventListener('click', function () {
      CHECK_ITEMS.forEach(function (c) { state.checklist[c.id] = true; });
      app.querySelectorAll('.check-item').forEach(function (b) { b.setAttribute('aria-checked', 'true'); });
      update();
    });
    document.getElementById('btnReset').addEventListener('click', function () {
      state.checklist = {};
      app.querySelectorAll('.check-item').forEach(function (b) { b.setAttribute('aria-checked', 'false'); });
      update();
    });
    document.getElementById('btnReady').addEventListener('click', function () {
      window.App.go('#/timer');
    });
  }

  /* ============ 练字方法 ============ */
  function renderMethod(app) {
    var html = head('练字方法', '看五分钟，写十分钟');
    html += '<div class="card">' +
      '<div class="howto" style="margin-bottom:14px"><div class="num">1</div><div><strong>先看 5 分钟示范</strong><span>打开碑帖或看一段视频，心里有个数。</span></div></div>' +
      '<div class="howto" style="margin-bottom:16px"><div class="num">2</div><div><strong>再动笔写 10 分钟</strong><span>慢一点没关系，一笔一画写清楚。</span></div></div>' +
      '<div class="timer-btns">' +
        '<button type="button" class="btn btn-primary" id="btnBeitie">' + I.book + '<span>打开 iPad 掌上碑帖</span></button>' +
        '<div id="beitieAlt"></div>' +
        '<button type="button" class="btn btn-secondary" id="btnBili">' + I.playSm + '<span>B站搜陈忠建</span></button>' +
      '</div>' +
      '</div>';
    html += '<div class="card">' +
      '<div class="card-title">' + I.book + '小提示</div>' +
      '<p class="muted" style="margin:0">先看 5 分钟示范，再动笔写 10 分钟。写累了就歇一歇，明天接着来。</p>' +
      '</div>';
    html += '<p class="quote">一步一步来，不着急，手会记住的。</p>';
    app.innerHTML = html;

    var alt = document.getElementById('beitieAlt');
    function showBeitieAlt() {
      alt.innerHTML = '<div class="alt-box"><p>没能自动打开「掌上碑帖」。</p>' +
        '<p>请打开 iPad 上的掌上碑帖，选择今天要练的字帖。</p>' +
        '<button type="button" class="btn btn-secondary btn-sm" id="btnBeitieAgain">再试一次</button></div>';
      document.getElementById('btnBeitieAgain').addEventListener('click', function () {
        alt.innerHTML = '';
        UI.openBeitie(showBeitieAlt);
      });
    }
    document.getElementById('btnBeitie').addEventListener('click', function () {
      alt.innerHTML = '';
      UI.openBeitie(showBeitieAlt);
    });

    document.getElementById('btnBili').addEventListener('click', function () {
      var kw = '陈忠建 书法';
      var url = 'https://search.bilibili.com/all?keyword=' + encodeURIComponent(kw);
      var copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(kw).then(function () { copied = true; }, function () {});
        }
      } catch (e) {}
      UI.openExternal(url, function () {
        // 打开失败：复制关键词 + 明确提示手动搜索
        UI.toast('打开失败了。请手动打开 B 站，搜索「陈忠建」', 4200);
      });
      setTimeout(function () {
        if (copied) UI.toast('已复制「陈忠建 书法」，去 B 站粘贴搜索就行', 3400);
      }, 400);
    });
  }

  /* ============ 计时 / 打卡页 ============ */
  var timerInterval = null;
  function stopTimerTick() { if (timerInterval) { clearInterval(timerInterval); timerInterval = null; } }

  function currentTimerHtml(state) {
    var t = state.timer;
    var running = !!(t && t.running);
    var paused = !!(t && !t.running);
    var cls = running ? 'running' : (paused ? 'paused' : 'idle');
    var label = running ? '正在计时…' : (paused ? '已暂停' : '还没开始');
    return '<div class="timer-card card">' +
      '<div class="timer-face" id="timerFace" aria-live="off">' + DB.hms(DB.elapsedMs(t)) + '</div>' +
      '<div class="timer-state ' + cls + '" id="timerState"><span class="dot"></span>' + label + '</div>' +
      '<div class="timer-btns">' +
        (!t ? '<button type="button" class="btn btn-primary btn-xl" id="btnStart">' + I.play + '开始计时</button>' : '') +
        (running ? '<div class="row2">' +
            '<button type="button" class="btn btn-secondary" id="btnPause">' + I.pause + '暂停</button>' +
            '<button type="button" class="btn btn-primary" id="btnFinish">' + I.stop + '结束并保存</button></div>' : '') +
        (paused ? '<div class="row2">' +
            '<button type="button" class="btn btn-primary" id="btnResume">' + I.play + '继续</button>' +
            '<button type="button" class="btn btn-secondary" id="btnFinish">' + I.stop + '结束并保存</button></div>' : '') +
      '</div>' +
      '<p class="timer-tip">' + (t ? '静下心来，写多少算多少。' : '点一下开始，写上几分钟，就算今天没白过。') + '</p>' +
      '</div>';
  }

  function bindTimer(app, state) {
    function repaint() {
      var card = app.querySelector('.timer-card');
      if (!card) return;
      var wrap = document.createElement('div');
      wrap.innerHTML = currentTimerHtml(state);
      card.replaceWith(wrap.firstChild);
      bindTimer(app, state);
    }
    function tick() {
      var face = document.getElementById('timerFace');
      if (face && state.timer) face.textContent = DB.hms(DB.elapsedMs(state.timer));
    }
    stopTimerTick();
    if (state.timer && state.timer.running) timerInterval = setInterval(tick, 250);

    var bStart = document.getElementById('btnStart');
    if (bStart) bStart.addEventListener('click', function () {
      DB.startTimer(state); DB.save(state); repaint();
    });
    var bPause = document.getElementById('btnPause');
    if (bPause) bPause.addEventListener('click', function () {
      DB.pauseTimer(state); DB.save(state); repaint();
    });
    var bResume = document.getElementById('btnResume');
    if (bResume) bResume.addEventListener('click', function () {
      DB.resumeTimer(state); DB.save(state); repaint();
    });
    var bFinish = document.getElementById('btnFinish');
    if (bFinish) bFinish.addEventListener('click', function () {
      var ms = DB.elapsedMs(state.timer);
      if (ms < 60000) {
        UI.sheet({
          title: '还没满 1 分钟',
          html: '<p>刚起笔吧？再写一会儿，至少满 1 分钟再保存。</p>',
          actions: [
            { label: '继续写', cls: 'btn-primary' },
            { label: '还是结束，不保存', cls: 'btn-ghost', onClick: function () { DB.clearTimer(state); DB.save(state); repaint(); } }
          ]
        });
        return;
      }
      var note = window.App.pendingNote || '';
      finishTimer(state, ms, note);
    });
  }

  function finishTimer(state, ms, note) {
    stopTimerTick();
    var t = state.timer;
    var minutes = Math.max(1, Math.round(ms / 60000));
    var startAt = t && t.startAt ? t.startAt : new Date().toISOString();
    DB.addSession(state, {
      date: t ? DB.ymd(new Date(t.startAt)) : DB.today(),
      startAt: startAt, endAt: new Date().toISOString(),
      minutes: minutes, note: note || '', source: 'timer'
    });
    DB.clearTimer(state);
    var unlocked = DB.checkAchievements(state);
    DB.save(state);
    window.App.pendingNote = '';
    UI.sheet({
      title: '今天已练字 ' + minutes + ' 分钟，真不错',
      html: '<p>又坚持一天，手会越来越稳。</p>',
      actions: [{ label: '好的', cls: 'btn-primary', onClick: function () {
        if (unlocked.length) setTimeout(function () { UI.showAchievements(unlocked); }, 80);
        if (window.App.current === 'timer') window.App.refresh();
      } }]
    });
  }

  function sessionListHtml(state) {
    var list = state.sessions.slice().sort(function (a, b) {
      return (b.startAt || '').localeCompare(a.startAt || '');
    }).slice(0, 12);
    if (!list.length) return '<p class="muted" style="margin:0">还没有记录，第一次练字从今天开始。</p>';
    var html = '<div class="rec-list">';
    list.forEach(function (s) {
      var src = s.source === 'manual' ? '补录' : '计时';
      var meta = DB.fmtDateLabel(s.date) + ' · ' + src + (s.source === 'timer' && s.startAt ? ' · 开始 ' + DB.hm(new Date(s.startAt).getTime()) : '');
      html += '<div class="rec-item">' + UI.FRUIT_SVG +
        '<div class="grow"><div class="d">' + esc(meta) + '</div>' +
        (s.note ? '<div class="m">' + esc(s.note) + '</div>' : '') +
        '</div><div class="mins">' + s.minutes + ' 分钟</div></div>';
    });
    html += '</div>';
    return html;
  }

  function renderTimer(app, state) {
    var todayM = DB.todayMinutes(state);
    var todayDone = todayM > 0;
    var html = head('打卡与计时', todayDone ? '今天已练 ' + todayM + ' 分钟' : DB.fmtDate(DB.today()) + ' 周' + DB.weekday(DB.today()));

    if (todayDone && !state.timer) {
      html += '<div class="card" style="margin-bottom:12px;border-color:var(--red-line);background:var(--red-soft)">' +
        '<div class="great" style="color:var(--red-deep)">今天已练字 ' + todayM + ' 分钟，真不错</div>' +
        '<div class="muted" style="margin-top:4px;font-size:.96rem">又坚持一天，手会越来越稳。</div>' +
        '</div>';
    }

    html += '<div id="timerBox"></div>';

    html += '<div class="card" style="margin-top:12px">' +
      '<div class="card-title">' + I.pen + '手动补录</div>' +
      '<form id="manualForm" novalidate>' +
        '<label class="field"><span>日期</span><input class="input" type="date" id="mDate" value="' + DB.today() + '" max="' + DB.today() + '" required></label>' +
        '<label class="field"><span>练了多少分钟</span>' +
          '<input class="input" type="number" id="mMin" inputmode="numeric" min="1" max="600" placeholder="比如 15" required>' +
        '</label>' +
        '<div class="quick-row" id="quickRow">' +
          '<button type="button" data-min="10">10分</button>' +
          '<button type="button" data-min="15">15分</button>' +
          '<button type="button" data-min="30">30分</button>' +
          '<button type="button" data-min="60">60分</button>' +
        '</div>' +
        '<label class="field" style="margin-top:14px"><span>备注（可不填）</span><input class="input" type="text" id="mNote" maxlength="120" placeholder="今天练了什么字"></label>' +
        '<button type="submit" class="btn btn-primary" id="btnManual">保存补录</button>' +
      '</form>' +
      '</div>';

    html += '<div class="card" style="margin-top:12px">' +
      '<div class="card-title">' + I.list + '最近记录</div>' + sessionListHtml(state) +
      '</div>';

    app.innerHTML = html;
    app.querySelector('#timerBox').innerHTML = currentTimerHtml(state);
    bindTimer(app, state);

    // 快速选分钟
    app.querySelectorAll('#quickRow button').forEach(function (b) {
      b.addEventListener('click', function () {
        app.querySelectorAll('#quickRow button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        document.getElementById('mMin').value = b.getAttribute('data-min');
      });
    });
    document.getElementById('manualForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var date = document.getElementById('mDate').value || DB.today();
      if (date > DB.today()) { UI.toast('日期不能晚于今天'); return; }
      var min = Math.round(Number(document.getElementById('mMin').value));
      if (!min || min < 1) { UI.toast('请填写练了多少分钟，至少 1 分钟'); return; }
      if (min > 600) { UI.toast('一次最多记 600 分钟，是不是输多了？'); return; }
      var note = document.getElementById('mNote').value;
      var d = DB.parseYmd(date);
      var endD = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
      var startD = new Date(endD.getTime() - min * 60000);
      DB.addSession(state, {
        date: date, startAt: startD.toISOString(), endAt: endD.toISOString(),
        minutes: min, note: note, source: 'manual'
      });
      var unlocked = DB.checkAchievements(state);
      DB.save(state);
      window.App.refresh();
      // 保存成功提示 + 成就
      UI.toast('已补录：' + DB.fmtDate(date) + ' 练字 ' + min + ' 分钟');
      if (unlocked.length) setTimeout(function () { UI.showAchievements(unlocked); }, 120);
    });
  }

  /* ============ 打卡记录 / 统计 ============ */
  function renderStats(app, state) {
    var st = DB.streak(state);
    var days = DB.totalDays(state);
    var total = DB.totalMinutes(state);
    var week = DB.weekMinutes(state);
    var last7 = DB.last7(state);
    var last30 = DB.last30(state);
    var now = new Date();
    var doneSet = DB.minutesByDate(state);

    var html = head('打卡记录', DB.fmtDate(DB.today()) + ' 周' + DB.weekday(DB.today()));

    html += '<section class="stat-grid" aria-label="练字统计">' +
      '<div class="stat"><div class="k">连续打卡</div><div class="v red">' + st + '<small>天</small></div></div>' +
      '<div class="stat"><div class="k">累计打卡</div><div class="v">' + days + '<small>天</small></div></div>' +
      '<div class="stat"><div class="k">累计练字</div><div class="v">' + fmtDur(total) + '</div></div>' +
      '<div class="stat"><div class="k">本周时长</div><div class="v">' + week + '<small>分钟</small></div></div>' +
      '</section>';

    html += '<div class="card" style="margin-top:12px">' +
      '<div class="card-title">' + I.chart + '最近 7 天（分钟）</div>' +
      window.Charts.barChart(last7) +
      '</div>';

    html += '<div class="card">' +
      '<div class="card-title">' + I.list + '最近 30 天</div>' +
      window.Charts.heatmap(last30) +
      '</div>';

    html += '<div class="card">' +
      '<div class="card-title">' + I.book + '累计时长</div>' +
      window.Charts.progress(total, 6000) +
      '<div class="progress-meta"><span>' + fmtDur(total) + ' / 100 小时</span><span>' + Math.min(100, (total / 6000) * 100).toFixed(1) + '%</span></div>' +
      (total < 6000 ? '<div class="tiny" style="margin-top:6px">慢慢来，离 100 小时还差 ' + fmtDur(6000 - total) + '。</div>' : '<div class="tiny" style="margin-top:6px">已经练满 100 小时，了不起！</div>') +
      '</div>';

    html += '<div class="card">' +
      '<div class="card-title">' + I.gear + '成就徽章（' + countGot(state) + '/' + DB.ACHIEVEMENTS.length + '）</div>' +
      badgesHtml(state) +
      '</div>';

    html += '<div class="card" style="margin-top:12px">' +
      '<div class="card-title">' + I.pen + '打卡日历</div>' +
      '<div class="timer-btns" style="margin-bottom:12px;margin-top:0"><div class="row2">' +
        '<button type="button" class="btn btn-ghost btn-sm" id="calPrev">‹ 上个月</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="calNext">下个月 ›</button>' +
      '</div></div>' +
      '<div id="calTitle" class="card-title" style="font-size:1.06rem;margin-bottom:8px"></div>' +
      '<div id="calBox"></div>' +
      '<div class="hm-legend" style="justify-content:flex-start;margin-top:10px">' + '<span style="width:14px;height:14px;display:inline-block">' + UI.FRUIT_SVG.replace('class="fruit"', 'class="fruit" style="width:14px;height:14px"') + '</span> 这一格有红果，就是练过字</div>' +
      '</div>';

    html += '<div class="card" style="margin-top:12px">' +
      '<div class="card-title">' + I.list + '最近记录</div>' + sessionListHtml(state) +
      '</div>';

    app.innerHTML = html;

    // 日历：默认显示本月，可翻月
    var calYear = now.getFullYear(), calMonth = now.getMonth();
    function paintCal() {
      document.getElementById('calTitle').textContent = calYear + ' 年 ' + (calMonth + 1) + ' 月';
      document.getElementById('calBox').innerHTML = window.Charts.calendar(state, calYear, calMonth, UI.FRUIT_SVG);
      document.getElementById('calNext').disabled = (calYear > now.getFullYear() || (calYear === now.getFullYear() && calMonth >= now.getMonth()));
    }
    paintCal();
    document.getElementById('calPrev').addEventListener('click', function () {
      calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; }
      paintCal();
    });
    document.getElementById('calNext').addEventListener('click', function () {
      calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; }
      paintCal();
    });
  }

  function fmtDur(min) {
    if (min < 60) return min + '<small>分钟</small>';
    var h = Math.floor(min / 60), m = min % 60;
    return h + '<small>小时</small>' + (m ? m + '<small>分</small>' : '');
  }

  function countGot(state) {
    return DB.ACHIEVEMENTS.filter(function (a) { return state.achievements[a.id]; }).length;
  }

  function badgesHtml(state) {
    var html = '<div class="badges">';
    DB.ACHIEVEMENTS.forEach(function (a) {
      var got = !!state.achievements[a.id];
      var medal = (a.id === 'first' || a.id === 'streak3' || a.id === 'streak30') ? UI.MEDALS.sprout :
                  (a.id === 'streak7') ? UI.MEDALS.brush : UI.MEDALS.clock;
      html += '<div class="badge' + (got ? ' got' : '') + '" aria-label="' + esc(a.name + (got ? '，已达成' : '，未达成')) + '">' +
        '<div class="ico">' + medal + '</div>' +
        '<div class="nm">' + esc(a.name) + '</div>' +
        '<div class="hint">' + (got ? '已达成' : esc(a.need)) + '</div>' +
        '</div>';
    });
    html += '</div>';
    return html;
  }

  /* ============ 设置页 ============ */
  function renderSettings(app, state) {
    var s = state.settings;
    var html = head('设置', '');
    html += '<div class="card">' +
      '<div class="card-title">' + I.bell + '每日提醒</div>' +
      '<div class="set-row"><div class="grow"><strong>每天提醒我练字</strong><span>到点发一条本地通知，不联网。</span></div>' +
        '<button type="button" class="switch" id="notifySwitch" role="switch" aria-checked="' + (s.notifyEnabled ? 'true' : 'false') + '" aria-label="每日提醒开关"></button></div>' +
      '<div class="set-row"><div class="grow"><strong>提醒时间</strong><span>每天这个时候提醒我</span></div>' +
        '<input class="input" type="time" id="remindTime" value="' + esc(s.remindTime || '20:00') + '"></div>' +
      '<div id="notifyHint" class="tiny" style="margin-top:10px"></div>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="btnTestNotify" style="margin-top:10px">发一条测试提醒</button>' +
      '</div>';

    html += '<div class="card">' +
      '<div class="card-title">' + I.list + '数据</div>' +
      '<div class="timer-btns" style="margin-top:0">' +
        '<button type="button" class="btn btn-secondary" id="btnExport">导出数据（JSON）</button>' +
        '<button type="button" class="btn btn-danger" id="btnClear">清空全部数据</button>' +
      '</div>' +
      '<p class="tiny" style="margin:10px 0 0">数据只保存在这台手机上，不上传、不联网。</p>' +
      '</div>';

    html += '<div class="card">' +
      '<div class="card-title">' + I.book + '关于红果代餐</div>' +
      '<p class="muted" style="margin:0 0 8px">本 App 只做提醒和记录，不限制其他 App。</p>' +
      '<p class="tiny" style="margin:0">不会读取其他 App 的使用记录，不会锁机，不会监控手机。练字这件事，靠的是慢慢来。</p>' +
      '<p class="tiny" style="margin:10px 0 0">红果代餐 · 版本 1.0</p>' +
      '</div>';
    app.innerHTML = html;

    var hint = document.getElementById('notifyHint');
    function paintHint() {
      if (!UI.notifySupported()) {
        hint.textContent = '这个浏览器不支持本地通知。也可以用手机自带的闹钟，设一个每天的提醒。';
        return;
      }
      if (Notification.permission === 'denied') {
        hint.textContent = '通知被浏览器关掉了。请在浏览器设置里重新允许本页面通知，或改用手机闹钟。';
      } else if (s.notifyEnabled) {
        hint.textContent = '每天 ' + s.remindTime + ' 提醒你「别刷短剧了，今天练字了吗？」。（页面开着或浏览器允许后台通知时会送达）';
      } else {
        hint.textContent = '打开开关后，会在每天固定时间提醒一次。';
      }
    }
    paintHint();

    var sw = document.getElementById('notifySwitch');
    sw.addEventListener('click', function () {
      if (s.notifyEnabled) {
        s.notifyEnabled = false; DB.save(state); sw.setAttribute('aria-checked', 'false'); paintHint();
        return;
      }
      UI.askNotify().then(function (res) {
        if (res === 'granted') {
          s.notifyEnabled = true; DB.save(state); sw.setAttribute('aria-checked', 'true');
          UI.toast('已开启每日提醒：' + s.remindTime, 2600);
        } else {
          UI.toast('没拿到通知权限，可以改用手机闹钟设一个提醒', 3600);
        }
        paintHint();
      }).catch(function () {
        UI.toast('这个浏览器暂时不支持通知，可以改用手机闹钟', 3600);
      });
    });

    document.getElementById('btnTestNotify').addEventListener('click', function () {
      if (!UI.notifySupported() || Notification.permission !== 'granted') {
        UI.toast('请先打开上面的提醒开关，允许通知后再试', 3000);
        return;
      }
      UI.showLocalNotify('红果代餐', '别刷短剧了，今天练字了吗？').then(function (ok) {
        UI.toast(ok ? '已发出测试提醒，看看通知栏' : '浏览器没显示通知，可以改用手机闹钟', 3000);
      });
    });

    var timeEl = document.getElementById('remindTime');
    timeEl.addEventListener('change', function () {
      s.remindTime = timeEl.value || '20:00'; DB.save(state); paintHint();
      UI.toast('提醒时间已改为 ' + s.remindTime, 2200);
    });

    document.getElementById('btnExport').addEventListener('click', function () {
      try {
        var payload = JSON.stringify(state, null, 2);
        var blob = new Blob([payload], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'hongguo-daican-' + DB.today() + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
        UI.toast('已导出：hongguo-daican-' + DB.today() + '.json', 3000);
      } catch (e) {
        UI.toast('导出没成功，请换个浏览器再试', 3000);
      }
    });

    document.getElementById('btnClear').addEventListener('click', function () {
      UI.sheet({
        center: true,
        title: '确定要清空吗？',
        html: '<p>所有练字记录、成就和设置都会被删掉，而且找不回来。建议先导出一份备份。</p>',
        actions: [
          { label: '先不清，我再想想', cls: 'btn-primary' },
          { label: '确定清空，全部删除', cls: 'btn-danger-solid', onClick: function () {
            var fresh = DB.defaultState();
            DB.save(fresh);
            window.App.state = fresh;
            UI.toast('已清空，一切从头开始。');
            window.App.refresh();
          } }
        ]
      });
    });
  }

  window.Views = {
    CHECK_ITEMS: CHECK_ITEMS,
    renderHome: renderHome,
    renderPrepare: renderPrepare,
    renderMethod: renderMethod,
    renderTimer: renderTimer,
    bindTimer: bindTimer,
    renderStats: renderStats,
    renderSettings: renderSettings,
    stopTimerTick: stopTimerTick
  };
})();
