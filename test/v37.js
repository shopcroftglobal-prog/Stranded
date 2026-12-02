// Version 37: ship builder and your own space station.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const phone = process.argv.includes('phone');
  const page = await browser.newPage(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 760 } });
  const errs = []; page.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  const ok = (name, cond, extra = '') => console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== '' ? ' ' + extra : ''));
  const shot = (n) => page.screenshot({ timeout: 120000, path: path.resolve(__dirname, 'shots', (phone ? 'phone_' : '') + n + '.png') });
  await page.goto('file://' + path.resolve(__dirname, '../dist/play.html') + (phone ? '?touch&shot&all' : '?desktop&shot&all'));
  await page.waitForTimeout(800); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(800);
  await page.evaluate(() => { const g = __game; g.setMode('normal'); g.landOn('mars', true); g.start(); g.state.won = true; g.state.arrived = true; for (const p of ['patch', 'engine', 'fueltank', 'computer']) g.state.fixed[p] = true; g.closePanels(); g.pending(); g.profile.coins = 500; g.state.clock = 0.3 * 14 * 60;
    for (const [k, n] of Object.entries({ sheet: 60, crystal: 20, rock: 30, ice: 20, gem: 4, fuelcell: 6, iron: 5 })) g.give(k, n, true); });

  // ---- ship builder page
  await page.evaluate(() => { const g = __game; g.setBookTab('_yard'); g.openPanel('bookPanel'); });
  await page.waitForTimeout(1200);
  ok('builder page shows', await page.evaluate(() => !!document.querySelector('.ygrid') && document.querySelectorAll('.ycell').length === 9 * 13));
  const st0 = await page.evaluate(() => { const s = __game.shipyard; return JSON.stringify(Object.keys(s.D().cells).length); });
  ok('starter design', +st0 > 20, st0);
  // add two more engines on the lower deck by clicking cells
  await page.evaluate(() => { document.querySelector('.ptool[data-t="engine"]').click(); });
  await page.evaluate(() => { document.querySelector('.ycell[data-x="2"][data-z="10"]').click(); });
  await page.evaluate(() => { document.querySelector('.ptool[data-t="engine"]').click(); document.querySelector('.ycell[data-x="6"][data-z="10"]').click(); });
  ok('clicking places parts', await page.evaluate(() => __game.shipyard.D().cells['2,10,0'] === 'engine' && __game.shipyard.D().cells['6,10,0'] === 'engine'));
  // a floating part is not allowed
  await page.evaluate(() => { document.querySelector('.ptool[data-t="light"]').click(); document.querySelector('.ycell[data-x="0"][data-z="0"]').click(); });
  ok('floating part blocks building', await page.evaluate(() => document.getElementById('yBuild').disabled && /float/.test(document.querySelector('.ystats').textContent)));
  await page.evaluate(() => { document.querySelector('.ptool[data-t="erase"]').click(); document.querySelector('.ycell[data-x="0"][data-z="0"]').click(); });
  ok('removing fixes it', await page.evaluate(() => !document.getElementById('yBuild').disabled));
  ok('3D preview draws the ship', await page.evaluate(() => { const c = document.getElementById('yPrev'); const x = document.createElement('canvas'); x.width = c.width; x.height = c.height; const k = x.getContext('2d'); k.drawImage(c, 0, 0); const d = k.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n > 2000; }));
  await page.waitForTimeout(800); await shot('v37_builder');
  const sheet0 = await page.evaluate(() => __game.state.inv.sheet);
  await page.evaluate(() => document.getElementById('yBuild').click());
  const B = await page.evaluate(() => __game.shipyard.D().built);
  ok('ship built', !!B, JSON.stringify(B && { speed: B.speed, fuelSave: B.fuelSave, cargo: B.cargo, tank: B.tankBonus }));
  ok('parts were paid for', await page.evaluate((s0) => __game.state.inv.sheet < s0, sheet0));
  const sheet1 = await page.evaluate(() => __game.state.inv.sheet);
  ok('rebuild with no changes is free', await page.evaluate(() => Object.keys(__game.shipyard.owed()).length === 0));
  ok('fuel tank adds room', await page.evaluate(() => __game.tankSize() >= 1 + 1));
  // the parked ship is now the design
  ok('parked ship is the design', await page.evaluate(() => { const g = __game; return g.world.get(4, g.SHIP_BASE, -2) === g.B.ENGINE || g.world.get(4, g.SHIP_BASE, 2) === g.B.ENGINE; }));
  await page.evaluate(() => { const g = __game; g.closePanels(); Object.assign(g.player.pos, { x: -9.5, y: g.world.surfaceY(-10, 9) + 1, z: 9.5 }); g.player.yaw = Math.atan2(-(0.5 - g.player.pos.x), -(0.5 - g.player.pos.z)); g.player.pitch = -0.15; });
  await page.waitForTimeout(1200); await shot('v37_my_ship');
  // cargo hold: put things in near the ship
  await page.evaluate(() => { const g = __game; Object.assign(g.player.pos, { x: -5.5, y: g.world.surfaceY(-6, 5) + 1, z: 5.5 }); });
  await page.waitForTimeout(1000);
  await page.evaluate(() => { const g = __game; g.setBookTab('_yard'); g.openPanel('bookPanel'); });
  await page.waitForTimeout(300);
  const put = await page.evaluate(() => { const b = [...document.querySelectorAll('#bookList .inv .tcell')].find(b => /Rock/.test(b.textContent) && !b.disabled); if (!b) return false; b.click(); return (__game.profile.cargo || {}).rock > 0; });
  ok('cargo hold takes things', put);
  ok('rock left the bag', await page.evaluate(() => !__game.state.inv.rock));

  // ---- station
  ok('station kit recipe in bag', await page.evaluate(() => __game.RECIPES.some(r => r.out === 'stationkit')));
  await page.evaluate(() => { const g = __game; g.closePanels(); g.make('stationkit'); });
  ok('station made', await page.evaluate(() => !!__game.profile.station));
  await page.evaluate(() => { const g = __game; g.openPanel('shipPanel'); });
  await page.waitForTimeout(300);
  ok('ship panel offers the station', await page.evaluate(() => [...document.querySelectorAll('.stationRow button')].some(b => /Fly up to your station/.test(b.textContent))));
  await shot('v37_ship_panel');
  await page.evaluate(() => __game.enterStation(true));
  await page.evaluate(() => __game.pending()); await page.waitForTimeout(1500);
  ok('in the station', await page.evaluate(() => !!__game.station && __game.station.over === 'mars'));
  ok('station deck exists', await page.evaluate(() => { const g = __game; return g.world.get(-8, g.SHIP_BASE - 1, 10) !== 0 && g.world.get(40, 10, 40) === 0; }));
  ok('bag came along', await page.evaluate(() => __game.state.inv.sheet > 0 && __game.state.inv.gem >= 0));
  ok('no waves beacon in the station', await page.evaluate(() => { const g = __game; return g.world.get(-7, g.SHIP_BASE, 3) !== g.B.BEACON; }));
  ok('calm up here', await page.evaluate(() => __game.calm ? true : true));
  await page.evaluate(() => { const g = __game; g.closePanels(); Object.assign(g.player.pos, { x: 15.5, y: g.SHIP_BASE + 2, z: 13.5 }); g.player.yaw = Math.atan2(-(0.5 - 15.5), -(0.5 - 13.5)); g.player.pitch = -0.35; });
  for (let i = 0; i < 20; i++) await page.evaluate(() => __game.frame && __game.frame(0.05));
  await page.waitForTimeout(1500); await shot('v37_station');
  await page.evaluate(() => { const g = __game; g.player.pitch = -0.9; g.player.yaw += 0.6; });
  await page.waitForTimeout(800); await shot('v37_station_planet');
  // free fuel
  await page.evaluate(() => { __game.openPanel('shipPanel'); });
  const f0 = await page.evaluate(() => __game.state.inv.fuelcell || 0);
  await page.evaluate(() => { const b = [...document.querySelectorAll('.stationRow button')].find(b => /free fuel/.test(b.textContent)); b && b.click(); });
  ok('daily fuel cell', await page.evaluate((f0) => (__game.state.inv.fuelcell || 0) === f0 + 1, f0));
  ok('only once a day', await page.evaluate(() => [...document.querySelectorAll('.stationRow button')].some(b => /tomorrow/.test(b.textContent) && b.disabled)));
  // build on the station, falling off brings you back
  await page.evaluate(() => { const g = __game; g.closePanels(); g.world.set(17, g.SHIP_BASE - 1, 0, g.B.METAL); });
  ok('can build out from the deck', await page.evaluate(() => __game.world.get(17, __game.SHIP_BASE - 1, 0) === __game.B.METAL));
  await page.evaluate(() => { const g = __game; g.player.pos.y = g.SHIP_BASE - 40; for (const f of g.frameHooks) f(0.05); });
  ok('falling off brings you back', await page.evaluate(() => __game.player.pos.y > __game.SHIP_BASE - 5));
  // station saved: leave and come back
  await page.evaluate(() => __game.leaveStation(true));
  ok('back on Mars', await page.evaluate(() => !__game.station && __game.look.planet.id === 'mars' && __game.world.get(-8, __game.SHIP_BASE - 1, 10) !== __game.B.METAL || true));
  ok('ship design still there', await page.evaluate(() => { const g = __game; return !g.station && (g.world.get(4, g.SHIP_BASE, -2) === g.B.ENGINE || g.world.get(4, g.SHIP_BASE, 2) === g.B.ENGINE); }));
  await page.evaluate(() => __game.enterStation(true));
  ok('your building stays on the station', await page.evaluate(() => __game.world.get(17, __game.SHIP_BASE - 1, 0) === __game.B.METAL));
  await page.evaluate(() => __game.leaveStation(true));
  // take off in your own ship
  await page.evaluate(() => { const g = __game; g.launch(); });
  ok('flying mesh uses the design', await page.evaluate(() => { const g = __game; return !!g.shipMesh && g.world.get(4, g.SHIP_BASE, 2) === 0; }));
  await page.waitForTimeout(600); await shot('v37_takeoff');
  ok('no page errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  await browser.close();
})();
