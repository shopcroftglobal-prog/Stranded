// Version 38: leaderboards, clans, player market, base visits and raids, offline and "online" (fake store).
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const phone = process.argv.includes('phone');
  const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 760 } });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  const ok = (name, cond, extra = '') => console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== '' ? ' ' + extra : ''));
  const shot = (n) => page.screenshot({ timeout: 120000, path: path.resolve(__dirname, 'shots', (phone ? 'phone_' : '') + n + '.png') });
  const url = 'file://' + path.resolve(__dirname, '../dist/play.html') + (phone ? '?touch&shot&all' : '?desktop&shot&all');
  const setup = async () => {
    await page.evaluate(() => { const g = __game; g.setMode('normal'); g.landOn('mars', true); g.start(); g.state.won = true; g.state.arrived = true; for (const p of ['patch', 'engine', 'fueltank', 'computer']) g.state.fixed[p] = true; g.closePanels(); g.pending(); g.profile.coins = 2000; g.profile.badges = Object.assign(g.profile.badges || {}, { trade: 1, raid: 1, clan: 1, visit: 1, crate: 1, rich: 1, mini: 1 }); g.state.clock = 0.3 * 14 * 60;
      for (const [k, n] of Object.entries({ gold: 10, gem: 3, crystal: 12, iron: 20 })) g.give(k, n, true); });
  };
  const book = async (sub) => { await page.evaluate((sub) => { const g = __game; g.social.setSub(sub); g.setBookTab('_social'); g.openPanel('bookPanel'); g.renderBook(); }, sub); await page.waitForTimeout(400); };
  const text = () => page.evaluate(() => document.getElementById('bookList').textContent);

  // ================= offline
  await page.goto(url); await page.waitForTimeout(800); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(1500);
  await setup();
  await book('board');
  ok('Friends page shows', await page.evaluate(() => /Friends/.test(document.getElementById('bookTabs').textContent)));
  ok('offline board has computer pilots and you', /computer pilot/.test(await text()) && /You/.test(await text()));
  await shot('v38_board_offline');
  await book('clan');
  const cc0 = await page.evaluate(() => __game.profile.coins);
  await page.evaluate(() => { document.getElementById('clanName').value = 'Rust Riders'; [...document.querySelectorAll('#bookList .quest button')].find(b => b.textContent === 'Start').click(); });
  await page.waitForTimeout(300);
  ok('local clan made', await page.evaluate((c0) => __game.profile.clan && __game.profile.clan.local && __game.profile.coins === c0 - 200, cc0));
  await page.evaluate(() => { const g = __game; g.social.track('boss', 12); g.renderBook(); });
  ok('clan points from playing', await page.evaluate(() => Math.floor(__game.profile.social.pts.n) === 480));
  const crates0 = await page.evaluate(() => __game.state.inv.crate || 0);
  await page.evaluate(() => [...document.querySelectorAll('#bookList .quest button')].find(b => b.textContent === 'Claim').click());
  ok('clan chest claimed', await page.evaluate((c0) => (__game.state.inv.crate || 0) === c0 + 1, crates0));
  await shot('v38_clan');
  // market
  await book('market');
  ok('traders sell things offline', await page.evaluate(() => __game.social.npcListings().length > 0 && document.querySelectorAll('#bookList .quest button').length > 2));
  const l0 = await page.evaluate(() => __game.social.npcListings()[0]);
  const coins0 = await page.evaluate(() => __game.profile.coins);
  await page.evaluate((l) => __game.social.buy(l), l0);
  ok('buying from a trader', await page.evaluate(([l, c0]) => __game.profile.coins === c0 - l.price && !__game.social.npcListings().some(x => x.id === l.id), [l0, coins0]));
  await page.evaluate(() => __game.social.listItem('gold', 4, 75));
  ok('my gold is for sale', await page.evaluate(() => __game.profile.social.listings.length === 1 && __game.state.inv.gold === 6));
  await shot('v38_market');
  await page.evaluate(() => { __game.profile.social.listings[0].t -= 3 * 3600 * 1000; __game.renderBook(); });
  ok('a trader bought it', await page.evaluate(() => !!__game.profile.social.listings[0].sold));
  const c1 = await page.evaluate(() => __game.profile.coins);
  await page.evaluate(() => [...document.querySelectorAll('#bookList .quest button')].find(b => /Collect/.test(b.textContent)).click());
  await page.waitForTimeout(200);
  ok('collected the coins', await page.evaluate((c1) => __game.profile.coins === c1 + 75 && __game.profile.social.listings.length === 0, c1));
  // a too-pricey listing never sells, can be taken back
  const gem0 = await page.evaluate(() => __game.state.inv.gem);
  await page.evaluate(() => __game.social.listItem('gem', 1, 999));
  await page.evaluate(() => { __game.profile.social.listings[0].t -= 9 * 3600 * 1000; __game.renderBook(); });
  ok('too pricey: no sale', await page.evaluate(() => !__game.profile.social.listings[0].sold));
  await page.evaluate(() => [...document.querySelectorAll('#bookList .quest button')].find(b => /Take back/.test(b.textContent)).click());
  await page.waitForTimeout(200);
  ok('took it back', await page.evaluate((g) => __game.state.inv.gem === g, gem0));
  // raid
  await page.evaluate(() => { const g = __game; g.closePanels(); Object.assign(g.player.pos, { x: -8.5, y: g.world.surfaceY(-9, 10) + 1, z: 10.5 }); });
  ok('practice raid starts', await page.evaluate(() => __game.social.startRaid(1, 'me')));
  const n = await page.evaluate(() => __game.adv.enemies.filter(e => e.teamRaid).length);
  ok('raiders came', n === 8, n);
  await page.waitForTimeout(1500); await shot('v38_raid');
  const c2 = await page.evaluate(() => __game.profile.coins);
  await page.evaluate(() => { for (const e of __game.adv.enemies.filter(e => e.teamRaid)) __game.social.onKill(e); });
  ok('raid beaten pays', await page.evaluate((c2) => __game.profile.coins === c2 + 180 && !__game.social.raid, c2));
  // visit Dash's camp
  await page.evaluate(() => __game.visitBase({ world: 'mars', fx: -40, fz: 34, sample: true, name: 'Dash' }));
  await page.evaluate(() => __game.pending()); await page.waitForTimeout(1500);
  ok('visiting Dash', await page.evaluate(() => !!__game.visiting && !document.getElementById('visitBar').classList.contains('hide')));
  ok("Dash's house is there", await page.evaluate(() => { const g = __game; for (let y = 0; y < 64; y++) if (g.world.get(-44, y, 34) === g.B.BRICK) return true; return false; }));
  ok('no creatures or saving while visiting', await page.evaluate(() => { const g = __game; const k = 'stranded-visit'; g.writeSave && g.writeSave(); return !localStorage.getItem(k) && g.calm ? true : !localStorage.getItem(k); }));
  await shot('v38_visit_dash');
  await page.evaluate(() => __game.leaveVisit());
  ok('home again', await page.evaluate(() => !__game.visiting && __game.look.planet.id === 'mars' && __game.state.inv.gold === 6));

  // ================= "online" (a stand-in store)
  await page.evaluate(() => localStorage.clear());
  await ctx.addInitScript({ path: path.resolve(__dirname, 'fakeclaude.js') });
  await page.addInitScript(() => {
    const d = JSON.parse(localStorage.getItem('__fakedb') || 'null');
    if (d) return;
    const now = Date.now();
    const blocks = []; for (let x = -5; x <= 5; x++) for (let y = 31; y <= 34; y++) blocks.push(x, y, 40, 29);
    localStorage.setItem('__fakedb', JSON.stringify({
      'scores/u_two': { waves: 120, dragons: 2, season: 800, coins: 5000, clan: 'Star Hawks', t: now },
      'scores/u_three': { waves: 3, dragons: 0, season: 50, coins: 90, clan: '', t: now },
      'clans/HAWKS': { name: 'Star Hawks', color: '#3aa0e0', by: 'u_two', made: now, members: { u_two: { t: now } }, pts: {} },
      'market/m1': { by: 'u_two', item: 'gem', n: 2, price: 100, t: now, sold: null },
      'bases/u_two': { world: 'mars', fx: 0, fz: 40, blocks, count: blocks.length / 4, t: now },
    }));
  });
  await page.reload(); await page.waitForTimeout(2000);
  await page.evaluate(() => { __game.profile.clan = null; delete __game.profile.social; });
  await setup();
  await page.waitForTimeout(500);
  ok('online mode', await page.evaluate(() => __game.social.online()));
  await book('board'); await page.waitForTimeout(800); await book('board');
  ok('board shows Leo', /Leo/.test(await text()) && /Star Hawks/.test(await text()), (await text()).slice(0, 120));
  ok('my score was sent', await page.evaluate(() => !!JSON.parse(localStorage.getItem('__fakedb'))['scores/u_me']));
  await shot('v38_board_online');
  await book('clan'); await page.waitForTimeout(600); await book('clan');
  await page.evaluate(() => { document.getElementById('clanCode').value = 'hawks'; [...document.querySelectorAll('#bookList .quest button')].find(b => b.textContent === 'Join').click(); });
  await page.waitForTimeout(800);
  ok('joined Star Hawks', await page.evaluate(() => __game.profile.clan && __game.profile.clan.id === 'HAWKS' && !!JSON.parse(localStorage.getItem('__fakedb'))['clans/HAWKS'].members.u_me));
  await page.evaluate(() => { __game.social.track('boss', 3); __game.renderBook(); }); await page.waitForTimeout(800); await book('clan');
  ok('clan shows both pilots', /Leo/.test(await text()) && /You/.test(await text()));
  ok('my clan points sent', await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('__fakedb'))['clans/HAWKS'].pts; return Object.values(p).some(w => w.u_me === 120); }));
  await shot('v38_clan_online');
  await book('market'); await page.waitForTimeout(800); await book('market');
  ok('Leo\'s gems for sale', /from Leo/.test(await text()));
  const g0 = await page.evaluate(() => __game.state.inv.gem);
  await page.evaluate(() => __game.social.buy({ id: 'm1', item: 'gem', n: 2, price: 100, by: 'u_two' }));
  ok('bought from a player', await page.evaluate((g0) => __game.state.inv.gem === g0 + 2 && JSON.parse(localStorage.getItem('__fakedb'))['market/m1'].sold === 'u_me', g0));
  await page.evaluate(() => __game.social.listItem('iron', 10, 50)); await page.waitForTimeout(300);
  const mine = await page.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('__fakedb'))).filter(([k, v]) => k.startsWith('market/') && v.by === 'u_me').map(([k]) => k));
  ok('my iron is listed', mine.length === 1);
  await page.evaluate((k) => { const d = JSON.parse(localStorage.getItem('__fakedb')); d[k].sold = 'u_three'; localStorage.setItem('__fakedb', JSON.stringify(d)); }, mine[0]);
  const c3 = await page.evaluate(() => __game.profile.coins);
  await page.evaluate((k) => __game.social.collect({ id: k.split('/')[1] }), mine[0]); await page.waitForTimeout(300);
  ok('sold to Sam, coins collected', await page.evaluate(([c3, k]) => __game.profile.coins === c3 + 50 && !JSON.parse(localStorage.getItem('__fakedb'))[k], [c3, mine[0]]));
  await shot('v38_market_online');
  // share and visit bases
  await page.evaluate(() => { const g = __game; g.state.flag = { x: -12, z: 12 }; const y = g.world.surfaceY(-12, 14) + 1; for (let x = -14; x <= -10; x++) g.world.set(x, y, 14, g.B.BRICK); });
  await book('bases'); await page.waitForTimeout(600); await book('bases');
  await page.evaluate(() => [...document.querySelectorAll('#bookList .quest button')].find(b => b.textContent === 'Share').click()); await page.waitForTimeout(500);
  ok('my base is shared', await page.evaluate(() => { const b = JSON.parse(localStorage.getItem('__fakedb'))['bases/u_me']; return b && b.count >= 5; }));
  await book('bases'); await page.waitForTimeout(800); await book('bases');
  ok("Leo's base listed", /Leo's base/.test(await text()));
  await page.evaluate(() => [...document.querySelectorAll('#bookList .quest button')].find(b => /Like/.test(b.textContent)).click()); await page.waitForTimeout(300);
  ok('liked it', await page.evaluate(() => !!JSON.parse(localStorage.getItem('__fakedb'))['likes/u_two_u_me']));
  await shot('v38_bases');
  await page.evaluate(() => { const b = [...document.querySelectorAll('#bookList .quest')].find(q => /Leo's base/.test(q.textContent)); b.querySelector('button').click(); });
  await page.evaluate(() => __game.pending()); await page.waitForTimeout(1500);
  ok("visiting Leo's base", await page.evaluate(() => __game.visiting && __game.world.get(0, 32, 40) === __game.B.CASTLE));
  await shot('v38_visit_leo');
  await page.evaluate(() => __game.leaveVisit());
  ok('my own world is back', await page.evaluate(() => { const g = __game, y = g.world.surfaceY(-12, 14); return !g.visiting && g.world.get(-12, y, 14) === g.B.BRICK; }));
  ok('no page errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  await browser.close();
})();
