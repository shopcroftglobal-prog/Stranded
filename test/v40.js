// Version 40: wild space, conquering a planet, the planet maker, sharing and visiting planets.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const phone = process.argv.includes('phone');
  const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 760 } });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  const ok = (name, cond, extra = '') => console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== '' ? ' ' + extra : ''));
  const shot = (n) => page.screenshot({ timeout: 120000, path: path.resolve(__dirname, 'shots', (phone ? 'phone_' : '') + n + '.png') });
  const url = 'file://' + path.resolve(__dirname, '../dist/play.html') + (phone ? '?touch&shot' : '?desktop&shot');
  await page.goto(url); await page.waitForTimeout(800); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(1500);
  await page.evaluate(() => { const g = __game; g.setMode('normal'); g.landOn('mars', true); g.start(); g.state.won = true; g.state.arrived = true; for (const p of ['patch', 'engine', 'fueltank', 'computer']) g.state.fixed[p] = true; g.closePanels(); g.pending(); g.profile.coins = 2000; g.state.clock = 0.3 * 14 * 60; });
  // locked at first
  ok('wild space locked at first', await page.evaluate(() => !__game.wilds.open()));
  await page.evaluate(() => { const g = __game; g.setBookTab('_wild'); g.openPanel('bookPanel'); });
  await page.waitForTimeout(300);
  ok('locked page lists the six worlds', await page.evaluate(() => /1 of 6/.test(document.getElementById('bookSum').textContent) && /The Moon/.test(document.getElementById('bookList').textContent)));
  await shot('v40_locked');
  // visit all six, get the star engine
  await page.evaluate(() => { const g = __game; for (const id of ['mars', 'moon', 'europa', 'proxima', 'trappist1e', 'lhs1140b']) g.profile.visited[id] = true; g.profile.ship.engine = 3; g.profile.ship.tank = 2; g.give('fuelcell', 6, true); g.closePanels(); });
  ok('wild space opens', await page.evaluate(() => __game.wilds.open()));
  ok('five wild planets ready', await page.evaluate(() => __game.wilds.unclaimed().length === 5 && __game.wilds.unclaimed().every(d => __game.planetById(d.id).id === d.id)));
  await page.evaluate(() => __game.openPanel('mapPanel'));
  await page.waitForTimeout(400);
  ok('star map lists wild worlds and other pilots', await page.evaluate(() => { const t = document.getElementById('mapList').textContent; return /Wild world 1/.test(t) && /not claimed/.test(t) && /Sunny Rock/.test(t) && /Dash's planet/.test(t); }));
  await shot('v40_starmap');
  // fly to wild world 1
  const wid = await page.evaluate(() => __game.wilds.unclaimed()[0].id);
  await page.evaluate((id) => __game.travel(id), wid);
  await page.waitForTimeout(3500);
  await page.evaluate(() => __game.pending());
  ok('landed on the wild world', await page.evaluate((id) => __game.look.planet.id === id && __game.look.planet.wild && !__game.look.planet.owner, wid));
  ok('wild world has its own seed and colours', await page.evaluate(() => { const l = __game.look; return __game.world.seed === l.planet.seed && l.planet.seed !== 20261114 && !!l.pal.redTop; }));
  ok('goal says nobody owns it', await page.evaluate(() => /nobody owns it/.test(document.getElementById('goal').textContent)));
  await page.waitForTimeout(1500);
  await shot('v40_wild_land');
  // claim it: fight the guardians
  await page.evaluate(() => { const g = __game; g.setBookTab('_wild'); g.openPanel('bookPanel'); });
  await page.waitForTimeout(300);
  ok('claim button shows', await page.evaluate(() => [...document.querySelectorAll('#bookList button')].some(b => b.textContent === 'Claim this planet')));
  await page.evaluate(() => [...document.querySelectorAll('#bookList button')].find(b => b.textContent === 'Claim this planet').click());
  await page.waitForTimeout(500);
  ok('guardians came', await page.evaluate(() => __game.adv.enemies.filter(e => e.guard).length === 4 && __game.wilds.fight.wave === 1));
  await page.waitForTimeout(800);
  await shot('v40_guardians');
  // beat the waves
  for (let w = 0; w < 3; w++) {
    await page.evaluate(() => { const g = __game; for (const e of g.adv.enemies.filter(e => e.guard)) { g.adv.strike(e, 1e9, 'test'); } });
    await page.waitForTimeout(600);
    const st = await page.evaluate(() => ({ f: __game.wilds.fight && { wave: __game.wilds.fight.wave, kills: __game.wilds.fight.kills }, left: __game.adv.enemies.filter(e => e.guard).length }));
    if (w < 2) { await page.evaluate(() => __game.wilds.update(4)); await page.waitForTimeout(300); }
    console.log('wave', w + 1, JSON.stringify(st));
  }
  await page.waitForTimeout(800);
  ok('planet claimed', await page.evaluate((id) => { const d = __game.profile.wilds[id]; return d && d.owner && d.owner.me && __game.look.planet.mine; }, wid));
  ok('claim badge', await page.evaluate(() => !!__game.profile.badges.claim));
  await page.waitForTimeout(2500);
  ok('planet maker open', await page.evaluate(() => !!document.getElementById('mkPrev') && !!document.getElementById('mkName')));
  await shot('v40_maker');
  // shape the planet
  await page.evaluate(() => {
    const inp = document.getElementById('mkName'); inp.value = 'Maple Moon'; inp.dispatchEvent(new Event('input'));
    const click = (row, txt) => { const r = [...document.querySelectorAll('.mkRow')].find(x => x.querySelector('b').textContent === row); [...r.querySelectorAll('button')].find(b => b.textContent === txt).click(); };
    click('Kind of land', 'Golden dunes'); click('Ground colour', 'Teal'); click('Sky colour', 'Pink'); click('In the sky', 'Huge rings');
    click('Mountains', 'Tall'); click('Seas', 'Water seas'); click('Gravity', 'Light'); click('Rare ore', 'Gold'); click('How much ore', 'Loads');
  });
  await page.waitForTimeout(300);
  await shot('v40_maker_picked');
  await page.evaluate(() => document.getElementById('mkSave').click());
  await page.waitForTimeout(1500);
  await page.evaluate(() => { __game.closePanels(); __game.pending(); });
  ok('planet saved with its new look', await page.evaluate((id) => { const g = __game, p = g.look.planet, d = g.profile.wilds[id]; return p.name === 'Maple Moon' && d.like === 'ring' && p.custom.rare === 'gold' && g.look.ores.gold < 1 && g.look.sky.bodies.includes('ring') && g.look.terrain.liquid && g.look.gravity === 0.3; }, wid));
  ok('book of planets lists it', await page.evaluate(() => { __game.setBookTab('_wild'); __game.openPanel('bookPanel'); return /Maple Moon/.test(document.getElementById('bookList').textContent); }));
  await page.evaluate(() => __game.closePanels());
  await page.waitForTimeout(2500);
  await shot('v40_my_planet');
  // build a base and come back after a reload: still mine, same look
  await page.evaluate(() => { const g = __game, p = g.player.pos; g.state.flag = { x: Math.floor(p.x) + 3, y: Math.floor(p.y), z: Math.floor(p.z) }; for (let i = 0; i < 5; i++) g.world.set(Math.floor(p.x) + 3 + i, Math.floor(p.y) + 1, Math.floor(p.z) + 3, 30, true); g.G.writeSave(); });
  await page.reload(); await page.waitForTimeout(1500);
  ok('after reload the planet is still there and mine', await page.evaluate((id) => { const g = __game; const p = g.planetById(id); return p.id === id && p.mine && p.name === 'Maple Moon'; }, wid));
  // visit Dash's planet
  await page.evaluate((id) => { const g = __game; g.landOn(id, true); g.start(); g.closePanels(); g.pending(); }, wid);
  await page.waitForTimeout(800);
  ok('landed back on my planet from the title', await page.evaluate((id) => __game.look.planet.id === id, wid));
  await page.evaluate(() => { __game.give('fuelcell', 6, true); __game.travel('wilddash'); });
  await page.waitForTimeout(3500);
  await page.evaluate(() => __game.pending());
  ok("on Dash's planet", await page.evaluate(() => __game.look.planet.id === 'wilddash' && __game.look.planet.owner.name === 'Dash' && !__game.look.planet.mine));
  ok('space tourist badge', await page.evaluate(() => !!__game.profile.badges.visitplanet));
  ok("visitors can dig on Dash's planet", await page.evaluate(() => { const g = __game; return !g.G.calm() || g.profile.free; }));
  await page.waitForTimeout(2500);
  await shot('v40_dash_planet');
  // share (fake online store)
  const fake = fs.readFileSync(path.resolve(__dirname, 'fakeclaude.js'), 'utf8');
  await page.addInitScript(fake);
  await page.reload(); await page.waitForTimeout(2000);
  await page.evaluate((id) => { const g = __game; g.landOn(id, true); g.start(); g.closePanels(); g.pending(); }, wid);
  await page.waitForTimeout(1500);
  await page.evaluate((id) => __game.wilds.share(id), wid);
  await page.waitForTimeout(800);
  ok('planet shared online', await page.evaluate((id) => { const db = JSON.parse(localStorage.getItem('__fakedb') || '{}'); const s = JSON.stringify(db); return /Maple Moon/.test(s) && !!__game.profile.wilds[id].shared; }, wid));
  // another pilot sees it
  await page.evaluate(() => { window.__fakeMe = 'u_other'; });
  ok('errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  await browser.close();
})();
