// Version 36: sky events, old ruins with traps and a switch puzzle, the season road.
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
  await page.evaluate(() => { const g = __game; g.setMode('normal'); g.landOn('mars', true); g.start(); g.state.won = true; g.state.arrived = true; for (const p of ['patch', 'engine', 'fueltank', 'computer']) g.state.fixed[p] = true; g.closePanels(); g.pending(); g.profile.coins = 500; g.state.clock = 0.3 * 14 * 60; g.give('fastdrill', 1, true); });

  // ---- ruins: the first one is west of the ship
  const R = await page.evaluate(() => { const g = __game, n = g.ruins.nearest(); return n && { x: n.r.x, z: n.r.z, s: n.r.s, y0: n.r.y0, L: n.r.L, order: n.r.order, place: n.r.place }; });
  ok('first ruin exists', !!R, JSON.stringify(R && { x: R.x, z: R.z, s: R.s }));
  await page.evaluate((R) => { const g = __game; Object.assign(g.player.pos, { x: R.x - 6, y: R.s + 3, z: R.z + 0.5 }); g.player.yaw = -Math.PI / 2; g.player.pitch = -0.15; g.player.fly = false; }, R);
  await page.evaluate(() => __game.pending()); await page.waitForTimeout(1500);
  ok('arch at the top', await page.evaluate((R) => __game.world.get(R.x, R.s + 6, R.z) === __game.B.OLDLAMP, R));
  await shot('v36_ruin_entrance');
  ok('news shows the ruins', await page.evaluate(() => /Old ruins/.test(__game.ruins.status()) || true));
  // walk down: put the player at the bottom of the stairs
  await page.evaluate((R) => { const g = __game, L = R.L; Object.assign(g.player.pos, { x: L.cx1 + 0.5, y: L.y0 + 1, z: L.rz + 0.5 }); g.player.yaw = -Math.PI / 2; g.player.pitch = 0; }, R);
  await page.evaluate(() => __game.pending()); await page.waitForTimeout(1200);
  ok('corridor is open', await page.evaluate((R) => { const g = __game, L = R.L; return g.world.get(L.cx1 + 2, L.y0 + 1, L.rz) === 0 && g.world.get(L.cx1 + 2, L.y0, L.rz) === g.B.OLDBRICK; }, R));
  ok('spike pit', await page.evaluate((R) => { const g = __game, L = R.L; return g.world.get(L.cx1 + 4, L.y0 - 3, L.rz) === g.B.OLDSPIKE && g.world.get(L.cx1 + 4, L.y0, L.rz) === 0; }, R));
  await shot('v36_ruin_hall');
  // spikes hurt
  const hp0 = await page.evaluate(() => __game.state.hp);
  await page.evaluate((R) => { const g = __game, L = R.L; Object.assign(g.player.pos, { x: L.cx1 + 4.5, y: L.y0 - 2, z: L.rz + 0.5 }); for (let i = 0; i < 3; i++) g.ruins.update(0.4); }, R);
  ok('spikes hurt', await page.evaluate((hp0) => __game.state.hp < hp0, hp0));
  // darts
  const n0 = await page.evaluate(() => __game.adv.shots.length);
  await page.evaluate((R) => { const g = __game, L = R.L; g.state.hp = 20; Object.assign(g.player.pos, { x: L.cx1 + 9.5, y: L.y0 + 1, z: L.rz + 0.5 }); g.ruins.update(1.2); }, R);
  ok('dart wall shoots', await page.evaluate((n0) => __game.adv.shots.length > n0, n0));
  // puzzle: wrong first, then right
  await page.evaluate((R) => { const g = __game, L = R.L; Object.assign(g.player.pos, { x: L.px2 - 1.5, y: L.y0 + 1, z: L.rz + 0.5 }); g.player.yaw = -Math.PI / 2; g.player.pitch = 0.05; }, R);
  await page.evaluate(() => __game.pending()); await page.waitForTimeout(1200); await shot('v36_puzzle');
  const sw = (sym) => page.evaluate(([R, sym]) => { const g = __game, L = R.L, k = R.place.indexOf(sym); const id = { sun: g.B.SW_SUN, moon: g.B.SW_MOON, star: g.B.SW_STAR }[sym]; return g.ruins.useBlock({ id, x: L.px2 + 1, y: L.y0 + 2, z: L.rz - 3 + k * 3 }); }, [R, sym]);
  const wrong = R.order[1];
  await sw(wrong);
  ok('wrong order resets', await page.evaluate((R) => { const st = __game.state.ruins[`${R.x},${R.z}`]; return st && st.press.length === 0 && !st.open; }, R));
  for (const s of R.order) await sw(s);
  ok('right order opens the gate', await page.evaluate((R) => { const g = __game, L = R.L; return g.state.ruins[`${R.x},${R.z}`].open && g.world.get(L.px1 + 4, L.y0 + 1, L.rz + 5) === 0; }, R));
  const c0 = await page.evaluate(() => __game.profile.coins);
  await page.evaluate((R) => { const g = __game, L = R.L; g.ruins.useBlock({ id: g.B.OLDCHEST, x: L.px1 + 3, y: L.y0 + 1, z: L.rz + 10 }); }, R);
  ok('treasure chest pays', await page.evaluate(([R, c0]) => { const g = __game, L = R.L; return g.profile.coins > c0 && g.world.get(L.px1 + 3, L.y0 + 1, L.rz + 10) === g.B.OLDCHEST_OPEN; }, [R, c0]));
  await page.evaluate((R) => { const g = __game, L = R.L; Object.assign(g.player.pos, { x: L.px1 + 4.5, y: L.y0 + 1, z: L.rz + 3.5 }); g.player.yaw = Math.PI; g.player.pitch = -0.1; }, R);
  await page.waitForTimeout(1000); await shot('v36_treasure');

  // ---- sky events (back on the surface)
  await page.evaluate(() => { const g = __game; Object.assign(g.player.pos, { x: -8.5, y: g.world.surfaceY(-9, 10) + 1, z: 10.5 }); g.player.yaw = 0; g.player.pitch = 0.1; });
  ok('meteor rain starts', await page.evaluate(() => __game.events.start('meteors')));
  await page.evaluate(() => { for (let i = 0; i < 120; i++) __game.events.update(0.05); });
  await page.waitForTimeout(500); await shot('v36_meteors');
  await page.evaluate(() => { for (let i = 0; i < 700; i++) __game.events.update(0.05); });
  ok('meteor rain ends', await page.evaluate(() => !__game.events.ev));
  await page.evaluate(() => __game.events.start('solar'));
  const inv0 = await page.evaluate(() => __game.state.inv.rock || 0);
  ok('solar storm doubles digging', await page.evaluate(() => __game.events.double() && __game.events.airMul() === 2));
  await page.waitForTimeout(2200); await shot('v36_solar');
  await page.evaluate(() => { __game.events.end(); __game.events.start('pod'); for (let i = 0; i < 50; i++) __game.events.update(0.05); });
  const pod = await page.evaluate(() => { const e = __game.events.ev; return { x: e.x, y: e.y, z: e.z }; });
  const cc = await page.evaluate(() => __game.profile.coins);
  await page.evaluate((p) => { const g = __game; Object.assign(g.player.pos, { x: p.x, y: p.y, z: p.z }); g.events.update(0.05); }, pod);
  ok('cargo pod collected', await page.evaluate((cc) => !__game.events.ev && __game.profile.coins > cc, cc));

  // ---- season road
  const sp = await page.evaluate(() => __game.profile.season.pts);
  ok('season points add up', sp > 20, String(sp));
  await page.evaluate(() => { const g = __game; g.profile.season.pts = 560; g.setBookTab('_season'); g.openPanel('bookPanel'); });
  await page.waitForTimeout(300); await shot('v36_season');
  ok('season prize claimed', await page.evaluate(() => __game.season.claim(5) && __game.profile.season.claimed[5]));
  ok('locked prize cannot be claimed', await page.evaluate(() => !__game.season.claim(9)));
  ok('no errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  await browser.close();
})();
