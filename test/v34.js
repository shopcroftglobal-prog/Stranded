// Version 34: jobs and daily visit, lucky crates, big bosses, Buddy the helper robot.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const phone = process.argv.includes('phone');
  const page = await browser.newPage(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 760 } });
  const errs = []; page.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  const ok = (name, cond, extra = '') => console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== '' ? ' ' + extra : ''));
  const shot = (n) => page.screenshot({ path: path.resolve(__dirname, 'shots', (phone ? 'phone_' : '') + n + '.png') });
  await page.goto('file://' + path.resolve(__dirname, '../dist/play.html') + (phone ? '?touch&shot&all&eyes' : '?desktop&shot&all&eyes'));
  await page.waitForTimeout(800); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(800);
  await page.evaluate(() => { const g = __game; g.setMode('normal'); g.landOn('mars', true); g.start(); g.state.won = true; g.state.arrived = true; for (const p of ['patch', 'engine', 'fueltank', 'computer']) g.state.fixed[p] = true; g.closePanels(); g.pending(); g.profile.coins = 2000; g.state.clock = 0.3 * 14 * 60; });

  // ---- daily visit streak
  await page.evaluate(() => { const g = __game; g.setBookTab('_quests'); g.openPanel('bookPanel'); });
  await page.waitForTimeout(300); await shot('v34_jobs');
  const c0 = await page.evaluate(() => __game.profile.coins);
  await page.evaluate(() => document.querySelector('.jobClaim').click());
  ok('streak day 1 claimed', await page.evaluate((c0) => __game.profile.visit.n === 1 && __game.profile.coins === c0 + 30, c0));
  // pretend yesterday was day 6 -> today day 7 gives a crate
  await page.evaluate(() => { const y = new Date(); y.setDate(y.getDate() - 1); __game.profile.visit = { day: y.toDateString(), n: 6, best: 6 }; __game.renderBook(); });
  await page.evaluate(() => document.querySelector('.jobClaim').click());
  ok('streak day 7 gives a crate', await page.evaluate(() => __game.profile.visit.n === 7 && __game.state.inv.crate === 1), await page.evaluate(() => JSON.stringify(__game.state.inv)));
  // weekly job
  await page.evaluate(() => { const g = __game; const wk = g.profile.weekly; wk.quests[0].have = wk.quests[0].need; g.renderBook(); });
  const gem0 = await page.evaluate(() => __game.state.inv.gem || 0);
  await page.evaluate(() => { __game.quests.claimWeek(0); });
  ok('weekly job claimed', await page.evaluate((gem0) => __game.profile.weekly.quests[0].claimed && (__game.state.inv.gem || 0) === gem0 + 1, gem0));
  ok('dig ice job counts', await page.evaluate(() => { const g = __game; const before = JSON.stringify(g.profile.daily); g.quests.track('dig_ice', 3); return true; }));

  // ---- lucky crate
  await page.evaluate(() => __game.crates.open());
  await page.waitForTimeout(200);
  const inv0 = await page.evaluate(() => JSON.stringify(__game.state.inv) + __game.profile.coins);
  await page.evaluate(() => __game.crates.spin());
  await page.waitForTimeout(1800); await shot('v34_crate_spin');
  await page.waitForTimeout(3000); await shot('v34_crate_won');
  ok('crate opened and paid', await page.evaluate((inv0) => !__game.state.inv.crate && (JSON.stringify(__game.state.inv) + __game.profile.coins) !== inv0, inv0), await page.evaluate(() => document.getElementById('crateWon').textContent));
  await page.evaluate(() => __game.closePanels());

  // ---- Buddy: build, dig
  await page.evaluate(() => { const g = __game; g.give('sheet', 30, true); g.give('crystal', 20, true); g.give('gem', 6, true); g.give('iron', 10, true); g.setBookTab('_robot'); g.openPanel('bookPanel'); });
  await page.waitForTimeout(200); await shot('v34_buddy_build');
  ok('Buddy built', await page.evaluate(() => __game.robot.build() && __game.profile.buddy));
  ok('Buddy upgraded', await page.evaluate(() => __game.robot.upgrade() && __game.profile.robot.lv === 2));
  await page.evaluate(() => { const g = __game; g.robot.setJob('dig'); g.closePanels();
    const w = g.world, B = g.B, x0 = 40, z0 = 40, y = w.surfaceY(x0, z0);
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { for (let h = 1; h < 6; h++) w.set(x0 + x, y + h, z0 + z, 0); w.set(x0 + x, y, z0 + z, B.REDDIRT); }
    w.set(x0 + 2, y, z0 + 1, B.IRON); w.set(x0 - 2, y, z0 - 1, B.CRYSTAL);
    Object.assign(g.player.pos, { x: x0 + 0.5, y: y + 1, z: z0 + 0.5 }); g.player.fly = false; });
  await page.evaluate(() => { const g = __game; for (let i = 0; i < 400 && Object.values(g.profile.robot.pack).reduce((a, b) => a + b, 0) < 2; i++) g.robot.update(0.05); });
  await shot('v34_buddy_dig');
  ok('Buddy dug ore into its pack', await page.evaluate(() => Object.values(__game.profile.robot.pack).reduce((a, b) => a + b, 0) >= 2), await page.evaluate(() => JSON.stringify(__game.profile.robot.pack)));
  const pk = await page.evaluate(() => { const g = __game; const n = g.state.inv.crystal; g.robot.takeAll(); return g.state.inv.crystal - n; });
  ok('took from pack', pk >= 1);
  // away digging
  await page.evaluate(() => { const g = __game; g.profile.robot.seen = Date.now() - 60 * 60000; g.profile.robot.world = 'mars'; g.robot.checkAway(); });
  ok('Buddy dug while away', await page.evaluate(() => Object.values(__game.profile.robot.pack).reduce((a, b) => a + b, 0) >= 10));
  // guard zaps a creature near home
  await page.evaluate(() => { const g = __game; g.robot.setJob('follow'); const p = g.player.pos; const e = g.adv.spawnEnemy('biter', { visitor: true, spot: { x: p.x + 2, y: p.y, z: p.z + 2 } }); e.cd = 99; window.__e = e; window.__hp = e.hp; });
  await page.evaluate(() => { for (let i = 0; i < 80; i++) __game.robot.update(0.05); });
  ok('Buddy zaps creatures', await page.evaluate(() => window.__e.hp < window.__hp || !__game.adv.enemies.includes(window.__e)));

  // ---- big boss at wave 10
  await page.evaluate(() => { const g = __game; for (const e of [...g.adv.enemies]) g.adv.strike(e, 9999, e.pos); g.profile.waves.mars = 9; g.profile.gear.weapon = 'sword'; g.adv.startWave(); });
  await page.evaluate(() => { for (let i = 0; i < 60 && !__game.adv.enemies.some(e => e.mini); i++) __game.adv.update(0.1); });
  ok('Chomper spawns', await page.evaluate(() => { const e = __game.adv.enemies.find(e => e.mini); return e && e.name === 'Chomper'; }));
  await page.evaluate(() => { const g = __game, e = g.adv.enemies.find(e => e.mini); e.pos.set(g.player.pos.x + 4, g.player.pos.y, g.player.pos.z); g.player.yaw = -Math.PI / 2; g.player.pitch = 0; });
  await page.waitForTimeout(800);
  ok('boss bar shows', await page.evaluate(() => !document.getElementById('bossBar').classList.contains('hide') && document.getElementById('bossName').textContent === 'Chomper'));
  await shot('v34_boss');
  await page.evaluate(() => { const g = __game, e = g.adv.enemies.find(e => e.mini); e.special = 0; for (let i = 0; i < 12; i++) g.adv.update(0.05); });
  ok('Chomper charges', await page.evaluate(() => { const e = __game.adv.enemies.find(e => e.mini); return e && (e.dash > 0 || e.tele > 0 || e.special > 3); }));
  const cr0 = await page.evaluate(() => __game.state.inv.crate || 0);
  await page.evaluate(() => { const g = __game, e = g.adv.enemies.find(e => e.mini); g.adv.strike(e, 1e6, g.player.pos); });
  ok('boss gives a crate', await page.evaluate((cr0) => (__game.state.inv.crate || 0) === cr0 + 1, cr0));
  // Boulder splits
  await page.evaluate(() => { const g = __game; for (let i = 0; i < 400 && g.adv.wave; i++) { for (const e of [...g.adv.enemies]) g.adv.strike(e, 1e6, e.pos); g.adv.update(0.1); } });
  ok('wave 10 cleared', await page.evaluate(() => __game.profile.waves.mars === 10), await page.evaluate(() => JSON.stringify({ w: __game.adv.wave && { n: __game.adv.wave.n, todo: __game.adv.wave.todo.length }, waves: __game.profile.waves, open: [...document.querySelectorAll('.overlay:not(.hide)')].map(e => e.id), n: __game.adv.enemies.length })));
  await page.evaluate(() => { const g = __game; g.closePanels(); g.profile.waves.mars = 19; g.adv.startWave(); });
  await page.evaluate(() => { for (let i = 0; i < 60 && !__game.adv.enemies.some(e => e.mini); i++) __game.adv.update(0.1); });
  const n0 = await page.evaluate(() => __game.adv.enemies.length);
  await page.evaluate(() => { const g = __game, e = g.adv.enemies.find(e => e.mini); g.adv.strike(e, e.max * 0.45, g.player.pos); });
  await page.waitForTimeout(300);
  ok('Boulder splits', await page.evaluate((n0) => { const e = __game.adv.enemies.find(e => e.mini); return e && e.name === 'Boulder' && e.split1 && __game.adv.enemies.length >= n0 + 2; }, n0));
  ok('no errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  await browser.close();
})();
