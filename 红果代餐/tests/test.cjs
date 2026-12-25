/* 红果代餐 —— 自动化验收脚本：用本机 Edge 跑完整流程 */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright-core');

const BASE = process.env.BASE || 'http://127.0.0.1:8765';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });

const results = [];
function ok(name, cond, extra) {
  results.push({ name, pass: !!cond, extra: extra || '' });
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  [' + extra + ']' : ''));
}

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'zh-CN' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => {
    const t = m.text();
    // beitie: 协议未注册属于预期的“唤起失败”，不计入错误
    if (/beitie:/i.test(t) || /scheme does not have a registered handler/i.test(t)) return;
    if (m.type() === 'error') errors.push('console: ' + t);
  });

  await page.goto(BASE + '/index.html', { waitUntil: 'load' });
  await page.waitForTimeout(500);

  // 1 首屏
  const hero = await page.locator('.hero-q').innerText();
  ok('首屏大字提示', hero.includes('别刷短剧了') && hero.includes('今天') && hero.includes('练字') && hero.includes('了吗'));
  ok('首屏温和提醒', (await page.locator('.notice').innerText()).includes('刷一集短剧的时间，够写一页字了'));
  const goCount = await page.locator('[data-go]').count();
  ok('首页 4 个入口', goCount === 4, 'count=' + goCount);
  await page.screenshot({ path: path.join(OUT, '01-home.png'), fullPage: true });

  // 2 开始练字 → 准备清单
  await page.locator('[data-go="practice"]').click();
  await page.waitForTimeout(300);
  ok('进入准备清单', page.url().includes('#/prepare'));
  const items = await page.locator('.check-item').count();
  ok('清单 8 项', items === 8, 'count=' + items);
  ok('未完成时按钮禁用', await page.locator('#btnReady').isDisabled());
  ok('未完成提示', (await page.locator('.muted').first().innerText()).includes('准备齐了再开始，心更静'));
  await page.screenshot({ path: path.join(OUT, '02-prepare-empty.png'), fullPage: true });

  // 勾选 3 项后仍禁用
  await page.locator('.check-item').nth(0).click();
  await page.locator('.check-item').nth(1).click();
  await page.locator('.check-item').nth(2).click();
  ok('部分勾选仍禁用', await page.locator('#btnReady').isDisabled());
  // 一键全选
  await page.locator('#btnAll').click();
  ok('一键全选后可开始', !(await page.locator('#btnReady').isDisabled()));
  // 重置
  await page.locator('#btnReset').click();
  ok('重置后清空', (await page.locator('.check-item[aria-checked="true"]').count()) === 0);
  // 全选并进入计时
  await page.locator('#btnAll').click();
  ok('全选后按钮文案', (await page.locator('#btnReady').innerText()).includes('准备好了，开始计时'));
  await page.screenshot({ path: path.join(OUT, '03-prepare-done.png'), fullPage: true });
  await page.locator('#btnReady').click();
  await page.waitForTimeout(300);
  ok('进入计时页', page.url().includes('#/timer'));

  // 3 计时
  ok('计时初始 00:00', (await page.locator('#timerFace').innerText()) === '00:00');
  await page.locator('#btnStart').click();
  await page.waitForTimeout(1500);
  const t1 = await page.locator('#timerFace').innerText();
  ok('计时在走', t1 !== '00:00', t1);
  await page.locator('#btnPause').click();
  const tPause = await page.locator('#timerFace').innerText();
  await page.waitForTimeout(700);
  ok('暂停后不走', (await page.locator('#timerFace').innerText()) === tPause, tPause);
  await page.locator('#btnResume').click();
  await page.waitForTimeout(600);
  ok('继续后又在走', (await page.locator('#timerFace').innerText()) !== tPause);
  await page.screenshot({ path: path.join(OUT, '04-timer.png'), fullPage: true });
  // 结束（不足 1 分钟 → 弹出提示）
  await page.locator('#btnFinish').click();
  await page.waitForTimeout(200);
  ok('不足 1 分钟有温和提示', (await page.locator('.overlay').innerText()).includes('还没满 1 分钟'));
  await page.locator('.overlay [data-act="1"]').click(); // 不保存
  await page.waitForTimeout(200);

  // 4 手动补录
  await page.locator('#quickRow button[data-min="15"]').click();
  await page.locator('#mNote').fill('练了永字八法');
  await page.locator('#btnManual').click();
  await page.waitForTimeout(400);
  const bodyText = await page.locator('body').innerText();
  ok('补录后显示今日已练字', bodyText.includes('今天已练字 15 分钟，真不错'));
  ok('补录出现成就弹窗', await page.locator('.overlay').count() > 0);
  if (await page.locator('.overlay').count()) {
    const achText = await page.locator('.overlay').innerText();
    ok('首次打卡成就文案', achText.includes('解锁成就') && achText.includes('首次打卡'));
    await page.screenshot({ path: path.join(OUT, '05-achievement.png') });
    await page.locator('.overlay .btn').click();
    await page.waitForTimeout(1500);
  }
  // 若还有弹窗继续点
  for (let i = 0; i < 4; i++) {
    if (await page.locator('.overlay').count()) { await page.locator('.overlay .btn').click(); await page.waitForTimeout(400); }
  }
  await page.screenshot({ path: path.join(OUT, '06-timer-after.png'), fullPage: true });

  // 5 统计页
  await page.locator('#btnHome').click();
  await page.waitForTimeout(250);
  const homeText = await page.locator('#app').innerText();
  ok('首页已打卡状态', homeText.includes('已打卡') && homeText.includes('15') && homeText.includes('练字 15 分钟，真不错'));
  await page.locator('[data-go="stats"]').click();
  await page.waitForTimeout(350);
  ok('进入打卡记录页', page.url().includes('#/stats'));
  const statText = await page.locator('#app').innerText();
  ok('统计卡片', statText.includes('连续打卡') && statText.includes('累计打卡') && statText.includes('累计练字') && statText.includes('本周时长'));
  ok('成就徽章', (await page.locator('.badge').count()) === 7 && (await page.locator('.badge.got').count()) === 1);
  ok('柱状图存在', (await page.locator('.svg-chart').count()) === 1);
  ok('热力图 30 格', (await page.locator('.hm-cell').count()) === 30);
  ok('进度条存在', (await page.locator('.progress').count()) === 1);
  ok('日历有红果', (await page.locator('.cal-day.done .fruit').count()) === 1);
  await page.screenshot({ path: path.join(OUT, '07-stats.png'), fullPage: true });

  // 6 设置页
  await page.locator('#btnSettings').click();
  await page.waitForTimeout(350);
  ok('进入设置页', page.url().includes('#/settings'));
  const setText = await page.locator('#app').innerText();
  ok('关于说明', setText.includes('只做提醒和记录') && setText.includes('不限制其他 App'));
  ok('提醒时间控件', (await page.locator('#remindTime').inputValue()) === '20:00');
  await page.locator('#remindTime').fill('07:30');
  await page.locator('#remindTime').dispatchEvent('change');
  await page.waitForTimeout(200);
  // 导出
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 4000 }).catch(() => null),
    page.locator('#btnExport').click()
  ]);
  ok('导出 JSON', !!download, download ? download.suggestedFilename() : 'no download');
  if (download) {
    const p = path.join(OUT, 'export.json');
    await download.saveAs(p);
    const d = JSON.parse(fs.readFileSync(p, 'utf8'));
    ok('导出内容含打卡记录', d.sessions.length === 1 && d.sessions[0].minutes === 15 && d.sessions[0].note === '练了永字八法');
  }
  await page.screenshot({ path: path.join(OUT, '08-settings.png'), fullPage: true });

  // 7 刷新持久化
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(400);
  const raw = await page.evaluate(() => localStorage.getItem('hongguo.daican.v1'));
  const saved = JSON.parse(raw);
  ok('刷新后数据仍在', saved.sessions.length === 1 && saved.settings.remindTime === '07:30' && saved.checklist.bi === true);
  // 清空数据二次确认
  await page.locator('#btnSettings').click();
  await page.waitForTimeout(250);
  await page.locator('#btnClear').click();
  await page.waitForTimeout(200);
  ok('清空需二次确认', (await page.locator('.overlay').innerText()).includes('确定要清空吗'));
  await page.locator('.overlay [data-act="0"]').click();
  await page.waitForTimeout(200);
  const still = await page.evaluate(() => JSON.parse(localStorage.getItem('hongguo.daican.v1')).sessions.length);
  ok('取消清空后数据保留', still === 1);

  // 8 方法页
  await page.locator('#btnHome').click();
  await page.waitForTimeout(200);
  await page.locator('[data-go="method"]').click();
  await page.waitForTimeout(300);
  ok('方法页说明', (await page.locator('.card').first().innerText()).includes('先看 5 分钟示范') || (await page.locator('#app').innerText()).includes('再动笔写 10 分钟'));
  const ml = await page.locator('#app').innerText();
  ok('方法页两个大按钮', ml.includes('打开 iPad 掌上碑帖') && ml.includes('B站搜陈忠建'));
  await page.locator('#btnBeitie').click();
  await page.waitForTimeout(2300);
  const altText = await page.locator('#beitieAlt').innerText();
  ok('碑帖唤起失败降级提示', altText.includes('掌上碑帖') && altText.includes('选择今天要练的字帖'), altText.replace(/\n/g, ' '));
  await page.screenshot({ path: path.join(OUT, '09-method.png'), fullPage: true });

  // 9 回到首页，检查 375 / 430 宽度
  await page.locator('#btnHome').click();
  await page.waitForTimeout(250);
  for (const w of [375, 430]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.waitForTimeout(200);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok('宽度 ' + w + ' 无横向溢出', overflow <= 1, 'overflow=' + overflow);
  }
  await page.screenshot({ path: path.join(OUT, '10-home-430.png'), fullPage: true });

  // 10 最小按钮高度
  await page.setViewportSize({ width: 375, height: 900 });
  await page.waitForTimeout(150);
  const small = await page.evaluate(() => {
    const bad = [];
    document.querySelectorAll('button, .btn').forEach(b => {
      if (b.offsetParent === null) return;
      const r = b.getBoundingClientRect();
      if (r.height < 52) bad.push((b.id || b.className || b.textContent.slice(0, 8)) + ':' + Math.round(r.height));
    });
    return bad;
  });
  ok('所有可见按钮高度≥52px', small.length === 0, small.join(', '));

  // 11 PWA manifest + SW
  const sw = await page.evaluate(async () => { try { const r = await navigator.serviceWorker.getRegistration(); return !!r; } catch (e) { return false; } });
  ok('Service Worker 已注册', sw);
  const manifest = await page.evaluate(async () => { try { const r = await fetch('./manifest.webmanifest'); const j = await r.json(); return j.name + '|' + j.icons.length; } catch (e) { return 'err'; } });
  ok('manifest 可读', manifest.includes('红果代餐'), manifest);

  // 12 JS 错误
  ok('无页面 JS 错误', errors.length === 0, errors.join(' | '));

  await browser.close();
  const failed = results.filter(r => !r.pass);
  console.log('\n==== ' + (failed.length ? 'FAILED ' + failed.length : 'ALL PASS ' + results.length) + ' ====');
  fs.writeFileSync(path.join(__dirname, 'result.json'), JSON.stringify(results, null, 2));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
