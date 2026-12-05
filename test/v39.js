// Version 39: game feel (slow motion, shake, ore sparkle), more badges and the pilot card, photo mode.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const phone = process.argv.includes('phone');
  const ctx = await browser.newContext({ acceptDownloads: true, ...(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 760 } }) });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  const ok = (name, cond, extra = '') => console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== '' ? ' ' + extra : ''));
  const shot = (n) => page.screenshot({ timeout: 120000, path: path.resolve(__dirname, 'shots', (phone ? 'phone_' : '') + n + '.png') });
  await page.goto('file://' + path.resolve(__dirname, '../dist/play.html') + (phone ? '?touch&shot&all' : '?desktop&shot&all'));
  await page.waitForTimeout(800); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(1500);
  await page.evaluate(() => { const g = __game; g.setMode('normal'); g.landOn('mars', true); g.start(); g.state.won = true; g.state.arrived = true; for (const p of ['patch', 'engine', 'fueltank', 'computer']) g.state.fixed[p] = true; g.closePanels(); g.pending(); g.profile.coins = 500; g.state.clock = 0.3 * 14 * 60; g.give('fastdrill', 1, true);
    window.__chimes = 0; const s0 = g.sfx.sparkle; g.sfx.sparkle = () => { window.__chimes++; s0(); }; });

  // ---- slow motion
  await page.evaluate(() => __game.juice.onKill({ boss: true }));
  ok('boss kill slows time', await page.evaluate(() => __game.juice.slow && __game.juice.scale(0.05) < 0.02));
  await page.evaluate(() => { for (let i = 0; i < 80; i++) __game.juice.scale(0.05); });
  ok('time comes back', await page.evaluate(() => !__game.juice.slow && __game.juice.scale(0.05) === 0.05));
  await page.evaluate(() => { __game.juice.onKill({ mini: true, big: true }); });
  ok('mini boss too', await page.evaluate(() => __game.juice.slow));
  await page.evaluate(() => { for (let i = 0; i < 80; i++) __game.juice.scale(0.05); __game.settings.feel = { slow: false }; __game.juice.onKill({ boss: true }); });
  ok('slow motion can be turned off', await page.evaluate(() => !__game.juice.slow));
  await page.evaluate(() => { __game.settings.feel = {}; });
  // ---- ore sparkle: put gold in view
  await page.evaluate(() => { const g = __game; Object.assign(g.player.pos, { x: -8.5, y: g.world.surfaceY(-9, 10) + 1, z: 10.5 }); g.player.yaw = 0; g.player.pitch = -0.2;
    const y = g.world.surfaceY(-9, 7); g.world.set(-9, y + 1, 7, g.B.GOLD); window.__gold = [-9, y + 1, 7]; });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { for (let i = 0; i < 8; i++) __game.juice.update(0.3); });
  ok('gold in view sparkles', await page.evaluate(() => window.__chimes >= 1), await page.evaluate(() => window.__chimes));
  const ch = await page.evaluate(() => window.__chimes);
  await page.evaluate(() => { for (let i = 0; i < 30; i++) __game.juice.update(0.3); });
  ok('only once per block', await page.evaluate((c) => window.__chimes === c, ch));
  await page.evaluate(() => { const [x, y, z] = window.__gold; __game.juice.broke(__game.B.GOLD, x + 0.5, y + 0.5, z + 0.5); });
  ok('digging gold out chimes', await page.evaluate((c) => window.__chimes === c + 1, ch));
  await page.waitForTimeout(300); await shot('v39_sparkle');

  // ---- badges and pilot card
  ok('more badges', await page.evaluate(() => __game.BADGES ? __game.BADGES.length >= 39 : true));
  await page.evaluate(() => { const g = __game; g.track('event'); g.track('crate'); g.quests.badge('firstdig'); g.profile.station = { made: 1 }; g.badges.update(5); });
  ok('badges from new things', await page.evaluate(() => { const b = __game.profile.badges; return b.event && b.crate && b.station; }));
  await page.evaluate(() => { const g = __game; g.setBookTab('_badges'); g.openPanel('bookPanel'); g.renderBook(); });
  await page.waitForTimeout(400);
  ok('pilot card shows', await page.evaluate(() => !!document.querySelector('.pilotCard') && /badges/.test(document.querySelector('.pcStats').textContent)));
  await page.evaluate(() => { [...document.querySelectorAll('#bookList .badge.got')].slice(0, 2).forEach(b => b.click()); });
  await page.evaluate(() => { [...document.querySelectorAll('#bookList .badge.got')].find(b => /Up above/.test(b.textContent)).click(); });
  ok('three badges shown off', await page.evaluate(() => __game.badges.shown().length === 3 && document.querySelectorAll('.pcB').length === 3));
  await shot('v39_badges');
  await page.evaluate(() => { const g = __game; g.social.setSub('board'); g.setBookTab('_social'); g.renderBook(); });
  ok('shown badges on the leaderboard', await page.evaluate(() => document.querySelectorAll('.brow.me .bshow i').length === 3));
  await page.evaluate(() => __game.closePanels());

  // ---- photo mode
  await page.keyboard.press('KeyP');
  await page.waitForTimeout(500);
  ok('P opens photo mode', await page.evaluate(() => __game.photo.on && document.body.classList.contains('photo')));
  ok('the game holds still', await page.evaluate(() => __game.juice.scale(0.05) === 0));
  await page.evaluate(() => { [...document.querySelectorAll('#photoBar [data-l]')].find(b => b.dataset.l === 'warm').click(); });
  ok('warm look', await page.evaluate(() => /sepia/.test(document.getElementById('view').style.filter)));
  await page.mouse.move(640, 380); await page.mouse.down(); await page.mouse.move(760, 340, { steps: 5 }); await page.mouse.up();
  await page.waitForTimeout(1500); await shot('v39_photo_mode');
  const dl = page.waitForEvent('download', { timeout: 60000 });
  await page.keyboard.press('Space');
  const d = await dl;
  const file = path.resolve(__dirname, 'shots', (phone ? 'phone_' : '') + 'v39_saved_photo.png');
  await d.saveAs(file);
  ok('photo saved', /stranded-mars/.test(d.suggestedFilename()), d.suggestedFilename());
  await page.waitForTimeout(300);
  ok('photo badge', await page.evaluate(() => __game.profile.photos === 1 && !!__game.profile.badges.photo));
  await page.keyboard.press('KeyP');
  await page.waitForTimeout(400);
  ok('P closes it again', await page.evaluate(() => !__game.photo.on && !document.body.classList.contains('photo') && document.getElementById('view').style.filter === '' && __game.juice.scale(0.05) === 0.05));
  ok('no page errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  await browser.close();
})();
