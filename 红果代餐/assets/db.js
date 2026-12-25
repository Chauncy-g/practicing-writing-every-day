/* 红果代餐 —— 本地数据层（localStorage，无服务器、无登录） */
(function () {
  'use strict';

  var KEY = 'hongguo.daican.v1';

  function defaultState() {
    return {
      version: 1,
      sessions: [],            // { id, date:'YYYY-MM-DD', startAt:ISO, endAt:ISO, minutes, note, source:'timer'|'manual' }
      checklist: {},           // itemId -> true
      settings: { remindTime: '20:00', notifyEnabled: false, lastNotifiedDate: '' },
      achievements: {},        // id -> unlockedAt(ISO)
      timer: null              // 进行中的计时 { startAt, accMs, running, lastTick }
    };
  }

  var memory = null;
  function lsGet() {
    try { return localStorage.getItem(KEY); } catch (e) { return memory; }
  }
  function lsSet(v) {
    memory = v;
    try { localStorage.setItem(KEY, v); return true; } catch (e) { return false; }
  }

  function load() {
    var raw = lsGet();
    if (!raw) return defaultState();
    try {
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return defaultState();
      var base = defaultState();
      base.sessions = Array.isArray(d.sessions) ? d.sessions : [];
      base.checklist = d.checklist && typeof d.checklist === 'object' ? d.checklist : {};
      base.settings = Object.assign(base.settings, d.settings || {});
      base.achievements = d.achievements && typeof d.achievements === 'object' ? d.achievements : {};
      base.timer = d.timer || null;
      return base;
    } catch (e) {
      return defaultState();
    }
  }

  function save(state) {
    return lsSet(JSON.stringify(state));
  }

  /* ---------- 日期工具（全部本地时区） ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function parseYmd(s) {
    var p = String(s).split('-').map(Number);
    return new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
  }
  function addDays(ymdStr, n) {
    var d = parseYmd(ymdStr);
    d.setDate(d.getDate() + n);
    return ymd(d);
  }
  function today() { return ymd(new Date()); }
  function hm(ts) { var d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function hms(ms) {
    var t = Math.max(0, Math.floor(ms / 1000));
    var h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return (h > 0 ? h + ':' : '') + pad(m) + ':' + pad(s);
  }
  function weekday(ymdStr) {
    return '日一二三四五六'.charAt(parseYmd(ymdStr).getDay());
  }
  function fmtDate(ymdStr) {
    var d = parseYmd(ymdStr);
    return d.getMonth() + 1 + '月' + d.getDate() + '日';
  }
  function fmtDateLabel(ymdStr) {
    var t = today();
    if (ymdStr === t) return '今天';
    if (ymdStr === addDays(t, -1)) return '昨天';
    return fmtDate(ymdStr) + ' 周' + weekday(ymdStr);
  }

  /* ---------- 统计 ---------- */
  function pruneSessions(state) {
    // 同一天允许多次练字，统计时按日累加
    return state.sessions || [];
  }

  function minutesByDate(state) {
    var map = {};
    state.sessions.forEach(function (s) {
      map[s.date] = (map[s.date] || 0) + (Number(s.minutes) || 0);
    });
    return map;
  }

  function todayMinutes(state) {
    return minutesByDate(state)[today()] || 0;
  }

  function streak(state) {
    var map = minutesByDate(state);
    var cur = today();
    if (!map[cur]) {
      var y = addDays(cur, -1);
      if (!map[y]) return 0;
      cur = y;
    }
    var n = 0;
    while (map[cur]) { n++; cur = addDays(cur, -1); }
    return n;
  }

  function totalDays(state) { return Object.keys(minutesByDate(state)).length; }
  function totalMinutes(state) {
    return state.sessions.reduce(function (a, s) { return a + (Number(s.minutes) || 0); }, 0);
  }
  function weekMinutes(state) {
    var map = minutesByDate(state);
    var t = today(), sum = 0;
    for (var i = 0; i < 7; i++) sum += map[addDays(t, -i)] || 0;
    return sum;
  }
  function last7(state) {
    var map = minutesByDate(state);
    var t = today(), out = [];
    for (var i = 6; i >= 0; i--) {
      var d = addDays(t, -i);
      out.push({ date: d, minutes: map[d] || 0 });
    }
    return out;
  }
  function last30(state) {
    var map = minutesByDate(state);
    var t = today(), out = [];
    for (var i = 29; i >= 0; i--) {
      var d = addDays(t, -i);
      out.push({ date: d, minutes: map[d] || 0 });
    }
    return out;
  }
  function monthDays(state, year, month, doneSet) {
    // 返回该月第一天星期偏移 + 每一天是否打卡
    var first = new Date(year, month, 1);
    var offset = first.getDay();
    var days = new Date(year, month + 1, 0).getDate();
    var t = today(), out = [];
    for (var i = 1; i <= days; i++) {
      var d = new Date(year, month, i);
      var k = ymd(d);
      out.push({ day: i, date: k, done: !!doneSet[k], isToday: k === t, future: k > t });
    }
    return { offset: offset, days: out };
  }

  /* ---------- 成就 ---------- */
  var ACHIEVEMENTS = [
    { id: 'first',  name: '首次打卡',  need: '完成第 1 次练字',   test: function (s) { return totalDays(s) >= 1; },
      msg: '好的开始！这一笔，就是新的开始。' },
    { id: 'streak3', name: '连续 3 天', need: '连续 3 天',         test: function (s) { return streak(s) >= 3; },
      msg: '又坚持一天，手会越来越稳。' },
    { id: 'streak7', name: '连续 7 天', need: '连续 7 天',         test: function (s) { return streak(s) >= 7; },
      msg: '一周啦，字里已经有你的脾气了。' },
    { id: 'streak30', name: '连续 30 天', need: '连续 30 天',      test: function (s) { return streak(s) >= 30; },
      msg: '整整一个月，这份耐心比字还值钱。' },
    { id: 'h10',   name: '累计 10 小时', need: '累计练满 10 小时', test: function (s) { return totalMinutes(s) >= 600; },
      msg: '十个小时的笔墨，手记住了。' },
    { id: 'h50',   name: '累计 50 小时', need: '累计练满 50 小时', test: function (s) { return totalMinutes(s) >= 3000; },
      msg: '五十个小时，慢慢来，比较快。' },
    { id: 'h100',  name: '累计 100 小时', need: '累计练满 100 小时', test: function (s) { return totalMinutes(s) >= 6000; },
      msg: '一百个小时，字如其人，越来越稳。' }
  ];

  /* 检查并解锁新成就，返回新解锁的列表（调用方负责保存与弹窗） */
  function checkAchievements(state) {
    var unlocked = [];
    ACHIEVEMENTS.forEach(function (a) {
      if (!state.achievements[a.id] && a.test(state)) {
        state.achievements[a.id] = new Date().toISOString();
        unlocked.push(a);
      }
    });
    return unlocked;
  }

  /* ---------- 数据操作 ---------- */
  function uid() {
    return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function addSession(state, data) {
    var s = {
      id: uid(),
      date: data.date || today(),
      startAt: data.startAt || new Date().toISOString(),
      endAt: data.endAt || new Date().toISOString(),
      minutes: Math.max(1, Math.round(Number(data.minutes) || 0)),
      note: (data.note || '').trim().slice(0, 120),
      source: data.source || 'timer'
    };
    state.sessions.push(s);
    return s;
  }

  function removeSession(state, id) {
    var i = state.sessions.findIndex(function (x) { return x.id === id; });
    if (i >= 0) { state.sessions.splice(i, 1); return true; }
    return false;
  }

  /* ---------- 计时状态 ---------- */
  function startTimer(state) {
    state.timer = { startAt: new Date().toISOString(), accMs: 0, running: true, lastTick: Date.now() };
  }
  function pauseTimer(state) {
    if (!state.timer) return;
    if (state.timer.running) {
      state.timer.accMs += Date.now() - state.timer.lastTick;
      state.timer.running = false;
    }
  }
  function resumeTimer(state) {
    if (!state.timer) return;
    if (!state.timer.running) {
      state.timer.running = true;
      state.timer.lastTick = Date.now();
    }
  }
  function elapsedMs(timer) {
    if (!timer) return 0;
    return timer.accMs + (timer.running ? Date.now() - timer.lastTick : 0);
  }
  function clearTimer(state) { state.timer = null; }

  window.DB = {
    KEY: KEY,
    load: load, save: save,
    defaultState: defaultState,
    ymd: ymd, parseYmd: parseYmd, addDays: addDays, today: today,
    hm: hm, hms: hms, weekday: weekday, fmtDate: fmtDate, fmtDateLabel: fmtDateLabel,
    minutesByDate: minutesByDate, todayMinutes: todayMinutes, streak: streak,
    totalDays: totalDays, totalMinutes: totalMinutes, weekMinutes: weekMinutes,
    last7: last7, last30: last30, monthDays: monthDays,
    ACHIEVEMENTS: ACHIEVEMENTS, checkAchievements: checkAchievements,
    addSession: addSession, removeSession: removeSession,
    startTimer: startTimer, pauseTimer: pauseTimer, resumeTimer: resumeTimer,
    elapsedMs: elapsedMs, clearTimer: clearTimer
  };
})();
