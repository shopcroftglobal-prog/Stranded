// Version 35: merchant ship, night raiders, rides, Dash the rival pilot, baby dragons.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const phone = process.argv.includes('phone');
  const page = await browser.newPage(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 760 } });
  const errs = []; page.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  const ok = (name, cond, extra = '') => console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== '' ? ' ' + extra : ''));
  const shot = (n) => page.screenshot({ path: path.resolve(__dirname, 'shots', (phone ? 'phone_' : '') + n + '.png') });
  await page.goto('file://' + path.resolve(__dirname, '../dist/play.html') + (phone ? '?touch&shot&all&eyes' : '?desktop&shot&all'));
  await page.waitForTimeout(800); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(800);
  await page.evaluate(() => { const g = __game; g.setMode('normal'); g.landOn('mars', true); g.start(); g.state.won = true; g.state.arrived = true; for (const p of ['patch', 'engine', 'fueltank', 'computer']) g.state.fixed[p] = true; g.closePanels(); g.pending(); g.profile.coins = 5000; g.state.clock = 0.3 * 14 * 60;
    const w = g.world, B = g.B, x0 = 30, z0 = 30, y = w.surfaceY(x0, z0);
    for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) { for (let h = 1; h < 8; h++) w.set(x0 + x, y + h, z0 + z, 0); w.set(x0 + x, y, z0 + z, B.REDDIRT); }
    Object.assign(g.player.pos, { x: x0 + 0.5, y: y + 1, z: z0 + 0.5 }); g.player.fly = false; window.__P = { x0, z0, y }; });
  const tick = (n, dt = 0.05) => page.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) for (const f of __game.frameHooks) f(dt); }, [n, dt]);

  // ---- rides: tame the Sand lizard and ride it
  await tick(2);
  ok('wild Sand lizard roams', await page.evaluate(() => !!__game.mounts.wild && !!__game.state.mount));
  await page.evaluate(() => { const g = __game, P = window.__P; Object.assign(g.state.mount, { x: P.x0 + 2.5, y: P.y + 1, z: P.z0 + 0.5 }); g.give('ice', 5, true); g.give('sheet', 5, true); g.give('rock', 8, true); g.player.yaw = -Math.PI / 2; });
  for (let k = 0; k < 3; k++) await page.evaluate(() => __game.mounts.use());
  ok('tamed after 3 Ice', await page.evaluate(() => !!__game.profile.mounts.mars));
  await page.evaluate(() => { const g = __game, m = g.state.mount; Object.assign(g.player.pos, { x: m.x - 3.5, y: m.y, z: m.z + 2 }); g.player.yaw = Math.atan2(-(m.x - g.player.pos.x), -(m.z - g.player.pos.z)); g.player.pitch = -0.2; });
  await page.waitForTimeout(900); await shot('v35_lizard');
  await page.evaluate(() => { const g = __game, m = g.state.mount; Object.assign(g.player.pos, { x: m.x - 1.5, y: m.y, z: m.z }); });
  await page.evaluate(() => __game.make('saddle'));
  await page.evaluate(() => __game.mounts.use());
  ok('riding', await page.evaluate(() => __game.mounts.riding));
  await page.waitForTimeout(600);
  await page.evaluate(() => { const g = __game; g.player.yaw = Math.PI / 2 + 0.6; g.player.pitch = -0.25; });
  await page.waitForTimeout(800); await shot('v35_ride');
  ok('faster when riding', await page.evaluate(() => __game.player.speedMul >= 2));
  await page.evaluate(() => __game.mounts.use());
  ok('got off', await page.evaluate(() => !__game.mounts.riding && __game.player.speedMul === 1));

  // ---- merchant ship
  await page.evaluate(() => { const g = __game, EVERY = 25 * 60 * 1000; const now = Date.now(); const k = Math.floor(now / EVERY); window.__realNow = Date.now; Date.now = () => k * EVERY + 10000 + (window.__realNow() - now); });
  await tick(2);
  ok('merchant lands', await page.evaluate(() => __game.merchant.here));
  await page.evaluate(() => { const g = __game, m = g.merchant.man; Object.assign(g.player.pos, { x: m.position.x, y: m.position.y + 0.2, z: m.position.z + 2 }); g.player.yaw = 0; g.player.pitch = -0.1; });
  await tick(60);
  await page.waitForTimeout(800); await shot('v35_merchant_ship');
  ok('merchant panel opens', await page.evaluate(() => __game.merchant.use() && !document.getElementById('merchantPanel').classList.contains('hide')));
  await shot('v35_merchant');
  const c0 = await page.evaluate(() => __game.profile.coins);
  await page.evaluate(() => document.querySelector('#merList button:not([disabled])').click());
  ok('bought from merchant', await page.evaluate((c0) => __game.profile.coins < c0, c0));
  await page.evaluate(() => { Date.now = window.__realNow; __game.closePanels(); });

  // ---- night raiders: a box with things in it, then a raid
  await page.evaluate(() => { const g = __game, P = window.__P, B = g.B; g.world.set(P.x0 - 4, P.y + 1, P.z0, B.BOX); g.state.boxes[`${P.x0 - 4},${P.y + 1},${P.z0}`] = { gold: 5, iron: 10 }; Object.assign(g.player.pos, { x: P.x0 + 8.5, y: P.y + 1, z: P.z0 + 0.5 }); });
  ok('raid starts', await page.evaluate(() => __game.raiders.raid() && __game.raiders.active.length >= 2));
  await page.evaluate(() => { const g = __game, P = window.__P; for (const e of g.raiders.active) { e.pos.set(P.x0 - 4 + 1.0, P.y + 1, P.z0 + 0.5); } });
  await page.evaluate(() => { for (let i = 0; i < 4; i++) for (const f of __game.frameHooks) f(0.05); });
  const loot = await page.evaluate(() => __game.raiders.active.some(e => e.raider.loot));
  ok('raider steals from an open box', loot, await page.evaluate(() => JSON.stringify(__game.state.boxes)));
  const gold0 = await page.evaluate(() => (__game.state.inv.gold || 0) + (__game.state.inv.iron || 0));
  await page.evaluate(() => { const g = __game; for (const e of [...g.raiders.active]) if (e.raider.loot) g.adv.strike(e, 1e6, e.pos); });
  ok('catching it gives the loot back', await page.evaluate((g0) => (__game.state.inv.gold || 0) + (__game.state.inv.iron || 0) > g0, gold0));
  await page.evaluate(() => { const g = __game; for (const e of [...g.raiders.active]) g.adv.strike(e, 1e6, e.pos); });
  // locked box
  await page.evaluate(() => { const g = __game, P = window.__P; g.give('lock', 1, true); g.raiders.useLock({ id: g.B.BOX, x: P.x0 - 4, y: P.y + 1, z: P.z0 }); g.state.boxes[`${P.x0 - 4},${P.y + 1},${P.z0}`] = { gold: 5 }; g.raiders.raid(); for (const e of g.raiders.active) e.pos.set(P.x0 - 3, P.y + 1, P.z0 + 0.5); for (let i = 0; i < 4; i++) for (const f of g.frameHooks) f(0.05); });
  ok('locked box is safe', await page.evaluate(() => { const g = __game, P = window.__P; return g.state.boxes[`${P.x0 - 4},${P.y + 1},${P.z0}`].gold === 5 && g.raiders.active.every(e => !e.raider.loot); }));
  await page.evaluate(() => { const g = __game; for (const e of [...g.adv.enemies]) g.adv.strike(e, 1e6, e.pos); });

  // ---- Dash the rival pilot
  ok('Dash starts a race', await page.evaluate(() => __game.rival.start()));
  await tick(4);
  await page.waitForTimeout(700); await shot('v35_dash');
  ok('race shows in the news line', await page.evaluate(() => /Cargo race/.test(document.getElementById('newsLine').textContent) || /Cargo race/.test(__game.rival.status())));
  const w0 = await page.evaluate(() => { const g = __game, r = g.rival.race; Object.assign(g.player.pos, { x: r.px, y: r.py, z: r.pz }); for (const f of g.frameHooks) f(0.05); return g.profile.rival; });
  ok('you beat Dash', w0 && w0.won === 1, JSON.stringify(w0));

  // ---- baby dragon
  await page.evaluate(() => { const g = __game; g.closePanels(); g.hatchery.onDragon('mars'); });
  ok('first dragon gives an egg', await page.evaluate(() => __game.state.inv.egg_mars === 1));
  ok('egg goes in the nest', await page.evaluate(() => __game.hatchery.nest('mars')));
  await page.evaluate(() => { const g = __game; g.profile.dragons.nest.left = 0.1; for (const f of g.frameHooks) f(0.2); });
  ok('egg hatched', await page.evaluate(() => !!__game.profile.dragons.babies.mars && !!__game.hatchery.baby));
  await page.evaluate(() => { const g = __game; const p = g.player.pos; const e = g.adv.spawnEnemy('biter', { visitor: true, spot: { x: p.x + 3, y: p.y, z: p.z } }); e.cd = 99; window.__e = e; window.__hp = e.hp; for (let i = 0; i < 80; i++) g.hatchery.update(0.05); });
  ok('baby dragon puffs flames', await page.evaluate(() => window.__e.hp < window.__hp || !__game.adv.enemies.includes(window.__e)));
  await page.evaluate(() => { const g = __game; g.player.yaw += Math.PI; g.player.pitch = 0.2; });
  await page.waitForTimeout(800); await shot('v35_baby');
  await page.evaluate(() => { __game.setBookTab('_dragons'); __game.openPanel('bookPanel'); });
  await page.waitForTimeout(300); await shot('v35_dragons_page');
  ok('no errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  await browser.close();
})();
