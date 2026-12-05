// A ~10 minute fast-forward tour of the whole game, ending with Version 40 (your own planet).
// A bot plays while captions explain each feature. Run: node test/film40.js  -> film/tour.mp4
// Env: FROM=<scene index> TO=<scene index> to film only some scenes (for checking), FPS (default 12).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const OUT = path.resolve(__dirname, '../film');
const FR = OUT + '/' + (process.env.NAME || 'tour');   // frames, one folder per run so parts can film side by side
const MAXX = +(process.env.MAXX || 99), HOLDX = +(process.env.HOLDX || 1);   // top speed, and how much longer still pictures stay
const PART = process.env.PART ? JSON.parse(process.env.PART) : null;   // {n, of, title, sub, next}
const FPS = +(process.env.FPS || 12);
const FROM = +(process.env.FROM || 0), TO = +(process.env.TO || 99);
fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });

// the ship-fixing bot from the Mars walkthrough
const src = fs.readFileSync(path.resolve(__dirname, 'walkthrough.js'), 'utf8');
const BOT = src.slice(src.indexOf('const BOT = () => {') + 'const BOT = '.length, src.indexOf('\n};\n\n(async') + 2);

// the director: captions, title cards and simple behaviours, inside the page
const DIRECTOR = () => {
  const g = window.__game, P = () => g.player, EYE = 1.62, keys = g.keys, mouse = g.mouse;
  // hide the old walkthrough captions (that bot is only used to fix the ship)
  for (const el of [...document.body.children]) if (el.style && (el.style.zIndex === '99' || el.style.zIndex === '100')) el.style.setProperty('display', 'none', 'important');
  const css = (el, s) => { el.style.cssText = s; document.body.appendChild(el); return el; };
  const cap = css(document.createElement('div'), 'position:fixed;left:50%;transform:translateX(-50%);bottom:150px;z-index:99;background:rgba(10,6,14,.86);color:#fff3d6;border:2px solid #b89aff;padding:8px 16px;font:600 17px system-ui,sans-serif;max-width:74vw;border-radius:8px;text-align:center;display:none');
  const tag = css(document.createElement('div'), 'position:fixed;left:12px;bottom:12px;z-index:99;background:#b89aff;color:#1a0f2e;padding:4px 12px;font:bold 14px system-ui,sans-serif;border-radius:4px;display:none');
  const sp = css(document.createElement('div'), 'position:fixed;right:14px;bottom:14px;z-index:99;color:#ffe08a;font:bold 18px system-ui,sans-serif;text-shadow:0 2px 3px #000');
  const card = css(document.createElement('div'), 'position:fixed;inset:0;z-index:100;display:none;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(circle at 50% 40%,rgba(40,22,60,.93),rgba(6,3,10,.97));color:#ffe7a8;font:bold 40px system-ui,sans-serif;text-align:center;gap:14px');
  const D = { beh: null, t: 0, stuck: 0 };
  D.cap = (s) => { cap.textContent = s || ''; cap.style.display = s ? 'block' : 'none'; };
  D.tag = (s) => { tag.textContent = s || ''; tag.style.display = s ? 'block' : 'none'; };
  D.speed = (s) => { sp.textContent = s || ''; };
  D.card = (title, sub, small) => { card.innerHTML = `${small ? `<div style="font-size:16px;letter-spacing:3px;color:#b89aff">${small}</div>` : ''}<div>${title}</div><div style="font-size:20px;font-weight:normal;color:#fff3d6;max-width:72vw;line-height:1.4">${sub || ''}</div>`; card.style.display = 'flex'; };
  D.uncard = () => { card.style.display = 'none'; };
  const turn = (yaw, pitch, dt, k = 5) => {
    const p = P(); let d = yaw - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    p.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * k);
    p.pitch += Math.sign(pitch - p.pitch) * Math.min(Math.abs(pitch - p.pitch), dt * 3);
    return Math.abs(d) < 0.15;
  };
  const lookAt = (x, y, z, dt) => { const p = P(), dx = x - p.pos.x, dy = y - (p.pos.y + EYE), dz = z - p.pos.z; return turn(Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)), dt); };
  D.release = () => { keys.delete('KeyW'); keys.delete('Space'); keys.delete('ShiftLeft'); mouse.left = false; };
  const walkTo = (x, z, r, dt, run) => {
    const p = P(), dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz);
    if (d < r) { keys.delete('KeyW'); keys.delete('Space'); return true; }
    turn(Math.atan2(-dx, -dz), -0.12, dt);
    keys.add('KeyW'); if (run) keys.add('ShiftLeft');
    const s = Math.hypot(p.vel.x, p.vel.z);
    D.stuck = s < 1 ? D.stuck + dt : Math.max(0, D.stuck - dt);
    if (D.stuck > 0.25) keys.add('Space'); else keys.delete('Space');
    if (D.stuck > 3) { p.pos.x += dx / d * 2; p.pos.z += dz / d * 2; p.pos.y = g.world.surfaceY(Math.floor(p.pos.x), Math.floor(p.pos.z)) + 1.05; D.stuck = 0; }
    return false;
  };
  D.walkTo = walkTo; D.lookAt = lookAt; D.turn = turn;
  // behaviours, run every game step
  D.B = {
    still: () => { },
    pan: (dt, a) => { P().yaw += dt * (a.rate || 0.3); P().pitch += ((a.pitch ?? 0.05) - P().pitch) * dt; },
    wander: (dt, a) => { const p = P(); D.t += dt; p.yaw += dt * (a.rate ?? 0.18) * Math.sin(D.t * 0.3); keys.add('KeyW'); if (a.run) keys.add('ShiftLeft'); p.pitch += (-0.05 - p.pitch) * dt; const s = Math.hypot(p.vel.x, p.vel.z); D.stuck = s < 1 ? D.stuck + dt : 0; if (D.stuck > 0.2) keys.add('Space'); else keys.delete('Space'); if (D.stuck > 1.5) { p.yaw += 1.2; D.stuck = 0; } },
    go: (dt, a) => { if (walkTo(a.x, a.z, a.r || 2, dt, a.run)) { D.release(); if (a.then) D.beh = a.then; } },
    dig: (dt, a) => { const p = P(); keys.delete('KeyW'); turn(p.yaw + (a.spin || 0) * dt, a.pitch ?? -0.7, dt); mouse.left = true; D.t += dt; if (D.t > (a.every || 2.4)) { D.t = 0; p.yaw += 0.5; } },
    fight: (dt, a) => {
      const p = P(), es = g.adv.enemies.filter(e => e.hp > 0 && (!a.only || e[a.only]));
      if (!es.length) { D.release(); return; }
      const e = es.reduce((x, y) => (x.pos.distanceTo(p.pos) < y.pos.distanceTo(p.pos) ? x : y));
      const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z), h = (e.m.userData.height || 1) * 0.5, rad = e.m.userData.radius || 0;
      const rr = Math.abs(e.pos.y - p.pos.y) > 1.2 ? 1.2 : 2.2;
      if (d > rr + 0.2 + rad) { mouse.left = false; walkTo(e.pos.x, e.pos.z, rr + rad, dt, true); lookAt(e.pos.x, e.pos.y + h, e.pos.z, dt); }
      else { keys.delete('KeyW'); keys.delete('Space'); lookAt(e.pos.x, e.pos.y + h, e.pos.z, dt); mouse.left = true; }
      g.state.hp = Math.max(g.state.hp, 12);
    },
    build: (dt, a) => {
      // put the blocks of a little house down one by one (like a player placing them fast)
      D.t += dt; const per = a.per || 0.05;
      while (D.t > per && a.list.length) { D.t -= per; const [x, y, z, id] = a.list.shift(); g.world.set(x, y, z, id, true); if (a.list.length % 6 === 0) g.sfx.place && g.sfx.place(); }
      if (a.at) lookAt(a.at[0], a.at[1], a.at[2], dt * 0.5);
    },
    bot: (dt) => { const ph = window.__bot.tick(dt); if (ph !== 'ship' && ph !== 'launch') D.beh = null; },
  };
  D.set = (name, a = {}) => { D.release(); D.t = 0; D.stuck = 0; D.beh = name ? { name, a } : null; };
  D.step = (dt) => { if (!D.beh) return; const f = D.B[D.beh.name]; if (f) f(dt, D.beh.a); };
  D.closeAll = () => { document.querySelectorAll('.overlay').forEach(o => { if (!o.classList.contains('hide') && o.id !== 'travel') o.classList.add('hide'); }); };
  // a little house around x,z on the ground: walls, windows, door gap, roof, lamp
  D.house = (fx, fz, w = 3) => {
    const W = g.world, B = g.B, y0 = W.surfaceY(fx, fz), out = [];
    for (let x = fx - w; x <= fx + w; x++) for (let z = fz - w; z <= fz + w; z++) out.push([x, y0, z, B.METAL]);
    for (let y = y0 + 1; y <= y0 + 3; y++) for (let x = fx - w; x <= fx + w; x++) for (let z = fz - w; z <= fz + w; z++) {
      const edge = Math.abs(x - fx) === w || Math.abs(z - fz) === w; if (!edge) { out.push([x, y, z, B.AIR]); continue; }
      if (z === fz + w && x === fx && y < y0 + 3) { out.push([x, y, z, B.AIR]); continue; }
      out.push([x, y, z, y === y0 + 2 && (x === fx || z === fz) ? B.WINDOW : (Math.abs(x - fx) === w && Math.abs(z - fz) === w ? B.CASTLE : B.BRICK)]);
    }
    for (let x = fx - w - 1; x <= fx + w + 1; x++) for (let z = fz - w - 1; z <= fz + w + 1; z++) out.push([x, y0 + 4, z, B.SHIPDARK]);
    out.push([fx, y0 + 1, fz - 1, B.LAMP]);
    return out;
  };
  window.__D = D;
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(fs.readFileSync(path.resolve(__dirname, 'fakeclaude.js'), 'utf8'));
  await p.goto('file://' + path.resolve(__dirname, '../dist/play.html') + '?desktop&shot&film&god', { timeout: 90000 });
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('stranded-settings-v1', JSON.stringify({ quality: 'low', sound: 0, music: 0 })); localStorage.setItem('stranded-pilot', 'Maaz'); });
  await p.reload({ timeout: 90000 });
  await p.evaluate(() => { __game.profile.pilotName = 'Maaz'; document.getElementById('playBtn').click(); });
  await p.evaluate(() => { const g = __game; g.profile.guide = 99; for (let i = 0; i < 120; i++) g.frame(1 / 24, true); });
  await p.evaluate(`(${BOT})()`);
  await p.evaluate(DIRECTOR);
  const cdp = await p.context().newCDPSession(p);
  let n = 0, scene = 0;
  const t0 = Date.now();
  const grab = async () => { const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 80, optimizeForSpeed: true }); fs.writeFileSync(`${FR}/${String(n++).padStart(6, '0')}.jpg`, Buffer.from(r.data, 'base64')); };
  const ev = (f, a) => p.evaluate(f, a);
  // hold the picture still (title cards, open pages): one render, then copies of it
  const hold = async (sec) => { sec *= HOLDX; await ev(() => __game.frame(1 / 24)); await grab(); const last = `${FR}/${String(n - 1).padStart(6, '0')}.jpg`; for (let i = 1; i < Math.round(sec * FPS); i++) fs.copyFileSync(last, `${FR}/${String(n++).padStart(6, '0')}.jpg`); };
  // play the game for `sec` seconds of video; `x` times normal speed
  const play = async (sec, x = 1, until) => {
    if (x > MAXX) { sec *= x / MAXX; x = MAXX; }
    const steps = Math.max(1, Math.round(x * 24 / FPS));
    await ev((x) => __D.speed(x > 1.01 ? `▶▶ ${x}x` : ''), x);
    for (let i = 0; i < Math.round(sec * FPS); i++) {
      const done = await ev(([steps, until]) => { const D = __D, g = __game; for (let s = 0; s < steps; s++) { D.step(1 / 24); g.frame(1 / 24, s < steps - 1); } return until ? !!eval(until) : false; }, [steps, until || null]);
      await grab();
      if (done) break;
    }
    await ev(() => __D.speed(''));
  };
  const card = async (title, sub, sec = 3.5, small) => { CAPS.push({ t: +(n / FPS).toFixed(2), s: title + '. ' + sub, card: true }); await ev(() => { __D.cap(''); __D.tag(''); }); await ev(([a, b, c]) => __D.card(a, b, c), [title, sub, small]); await hold(sec); await ev(() => __D.uncard()); };
  const CAPS = [];   // when each caption appears, for the voiceover
  const cap = (s) => { if (s) CAPS.push({ t: +(n / FPS).toFixed(2), s }); return ev((s) => __D.cap(s), s); };
  const tag = (s) => ev((s) => __D.tag(s), s);
  const beh = (name, a) => ev(([n, a]) => __D.set(n, a), [name, a || {}]);
  const book = async (tab, sub, sec = 4.5, setup) => { await ev(([tab, sub]) => { const g = __game; __D.closeAll(); if (sub) g.social.setSub(sub); g.setBookTab(tab); g.openPanel('bookPanel'); g.renderBook(); }, [tab, sub]); if (setup) await ev(setup); await hold(sec); await ev(() => __D.closeAll()); };
  const panel = async (id, sec = 3) => { await ev((id) => { __D.closeAll(); __game.openPanel(id); }, id); await hold(sec); await ev(() => __D.closeAll()); };
  const fly = async (id, title) => {
    await ev((id) => { const g = __game; g.give('fuelcell', 8, true); __D.set(null); g.travel(id); }, id);
    await play(2.4, 1);
    await ev(() => { const g = __game; g.pending(); g.pending(); g.pending(); });
    await play(0.6, 1);
  };
  const eyes = () => ev(() => { const g = __game; if (g.behind) g.toggleView(); });   // always the classic first-person view
  const killAll = (only) => ev((only) => { const g = __game; for (const e of [...g.adv.enemies]) if (!only || e[only]) g.adv.strike(e, 1e9, 'film'); }, only || null);
  const log = (s) => console.log(`[${((Date.now() - t0) / 60000).toFixed(1)}m] frames ${n} (${(n / FPS / 60).toFixed(2)} min video) ${s}`);

  const SCENES = [
    // 0 ---------------------------------------------------------------- title + Mars
    async () => {
      if (!PART) await card('Stranded', 'A 10 minute tour of everything in the game, sped up. A bot plays, the captions explain.', 5, 'VERSION 40 · THE TOUR');
      await card('1 · Stranded on Mars', 'You crash on Mars with a broken ship. Dig, craft the parts, fix the ship.', 3.5, 'CHAPTER');
      await tag('Mars · fix the ship');
      await cap('The arrow at the top shows where to dig next. Hold the mouse to dig, blocks go into your bag.');
      await beh('bot');
      await play(24, 8, "!__D.beh");
      await cap('Make each part in your bag, walk back and fit it. Patch, engine, fuel tank, computer.');
      await play(26, 8, "!__D.beh");
      if (!(await ev(() => __game.state.won))) {
        await card('Time skip', 'The bot keeps digging and fitting parts until the ship is whole.', 2.5);
        await ev(() => { const g = __game; for (const p of ['patch', 'engine', 'fueltank', 'computer']) g.state.fixed[p] = true; g.state.won = true; g.state.arrived = true; g.renderGoal(); });
        await ev(() => { __D.set(null); __game.launch(); });
      }
      await cap('Ship fixed! Take off to test it, then land again. Now Mars is yours to explore.');
      await beh(null); await play(7, 1.5);
      await ev(() => { const g = __game; if (g.launchT >= 0 || !document.getElementById('win').classList.contains('hide')) g.landAgain(); __D.closeAll(); g.state.won = true; });
      await play(1, 1);
    },
    // 0b --------------------------------------------------------------- exploring Mars
    async () => {
      await card('Explore Mars', 'Real Mars landscapes: a giant volcano, deep canyons, layered hills, dark dunes, an ice cap and an old rover to find.', 4, 'CHAPTER');
      await tag('Mars · explore');
      await eyes(false);
      await cap('Walk anywhere. The world goes on and on, made as you explore.');
      await beh('wander', { rate: 0.2, run: true }); await play(14, 4);
      await cap('Make a Rover and press V to drive it. Much faster over the dunes.');
      await ev(() => { const g = __game; g.profile.rover = true; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyV' })); });
      await beh('wander', { rate: 0.15 }); await play(10, 3);
      await ev(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyV' })); });
      await cap('Dig down for iron, ice, purple crystal and gold. Rare ore sparkles and chimes when you spot it.');
      await eyes(true);
      await beh('dig', { pitch: -1.2, every: 3 }); await play(12, 4);
      await eyes(false);
      await ev(() => { const b = document.getElementById('upBtn'); if (b && !b.classList.contains('hide')) b.click(); }); await play(1, 1);
      await cap('Nights are dark and cold. Lamps and your home keep you safe; night raiders come for your things.');
      await ev(() => { const g = __game; g.state.clock = (g.adv.dayLength() || 840) * 0.55; });
      await beh('pan', { rate: 0.3, pitch: 0.1 }); await play(8, 3);
      await ev(() => { const g = __game; g.state.clock = (g.adv.dayLength() || 840) * 0.05; });
      await beh(null); await cap('');
    },
    // 1 ---------------------------------------------------------------- waves and dragons
    async () => {
      await card('2 · Waves and dragons', '50 waves of creatures on every planet. Big bosses at waves 10, 20, 30, 40 and a dragon at wave 50.', 3.5, 'CHAPTER');
      await tag('Mars · waves');
      await ev(() => { const g = __game; g.profile.owned.club = 1; g.profile.gear.weapon = 'club'; g.state.hp = 20; g.adv.startWave(); });
      await cap('Start a wave at the beacon by your ship. Beat every creature for coins and a chest.');
      await eyes(true);
      await beh('fight', { only: 'wave' });
      await play(10, 4, "!__game.adv.wave && !__game.adv.enemies.some(e => e.wave)");
      for (let i = 0; i < 4 && await ev(() => !!__game.adv.wave || __game.adv.enemies.some(e => e.wave)); i++) { await killAll(); await play(1, 2); }
      await beh(null); await play(2, 1);
      await ev(() => __D.closeAll());
      await card('Time skip', 'Skipping to wave 10: the first big boss, Chomper.', 2.5);
      await ev(() => { const g = __game; for (const e of [...g.adv.enemies]) g.adv.strike(e, 1e9, 'film'); g.jumpWave(9); g.state.hp = 20; g.adv.startWave(); __D.closeAll(); });
      await cap('Big bosses at waves 10, 20, 30 and 40, each with its own trick.');
      await beh('fight', {}); await play(10, 3);
      await killAll(); await play(3, 1); await killAll(); await beh(null); await play(1, 1); await ev(() => __D.closeAll());
      await cap('Forge better weapons as you go: rock club, iron sword, crystal sword, star blade.');
      await ev(() => { const g = __game; g.profile.owned.sword = 1; g.profile.owned.csword = 1; g.profile.owned.blade = 1; g.profile.gear.weapon = 'blade'; });
      await panel('forgePanel', 3);
      await card('Time skip', 'Skipping to wave 50: the Dust dragon of Mars.', 2.5);
      await ev(() => { const g = __game; g.jumpWave(49); g.state.hp = 20; g.adv.startWave(); });
      await cap('Each planet has its own dragon. When it falls, time slows down for a moment.');
      await beh('fight', {});
      await play(14, 3, "!__game.adv.enemies.some(e => e.boss && e.hp > 0)");
      await killAll(); await play(4, 1);
      await killAll(); await beh(null); await play(2, 1);
      await ev(() => __D.closeAll()); await eyes(false);
    },
    // 2 ---------------------------------------------------------------- living on a planet
    async () => {
      await card('3 · Make a home', 'Plant a Home flag, build a house, grow food, cook and brew. Your home keeps you safe at night.', 3.5, 'CHAPTER');
      await tag('Mars · home');
      await ev(() => { const g = __game; for (const [k, n] of Object.entries({ rock: 60, brick: 60, metal: 40, window: 12, lamp: 6, soil: 10, seeds: 8, iron: 30, crystal: 20, gold: 10, ice: 20 })) if (g.ITEMS[k]) g.give(k, n, true); });
      await panel('bag', 3.5);
      await cap('Build anything, block by block. Over 120 kinds of blocks in many colours.');
      await ev(() => { const g = __game, p = g.player.pos, fx = Math.floor(p.x) + 9, fz = Math.floor(p.z) - 2; g.state.flag = { x: fx, y: g.world.surfaceY(fx, fz + 5) + 1, z: fz + 5, name: 'Home' }; g.world.set(fx, g.world.surfaceY(fx, fz + 5) + 1, fz + 5, g.B.FLAG, true); __D.set('build', { list: __D.house(fx, fz, 3), per: 0.012, at: [fx, g.world.surfaceY(fx, fz) + 2, fz] }); });
      await play(9, 1);
      await beh(null);
      await book('_shop', null, 3);
      await cap('Farming, cooking at the stove, potions at the brewing stand, carts and wires, boats and fishing.');
      await panel('stovePanel', 2.5); await panel('brewPanel', 2.5);
      await cap('');
    },
    // 3 ---------------------------------------------------------------- helpers and creatures
    async () => {
      await card('4 · Friends on every world', 'Harmless creatures to catch, pets, rides, baby dragons and Buddy the helper robot.', 3.5, 'CHAPTER');
      await tag('Mars · creatures');
      await ev(() => { const g = __game; g.profile.buddy = true; g.profile.robot = Object.assign({ lv: 2, job: 'follow', pack: {}, seen: 0, world: null }, g.profile.robot || {}); });
      await cap('Walk around: friendly finds wander everywhere. Buddy follows you, lights the dark and digs for you.');
      await beh('wander', { rate: 0.25, run: true }); await play(10, 3);
      await beh(null);
      await book('_pets', null, 4); await book('_dragons', null, 4); await book('_robot', null, 4);
      await cap('');
    },
    // 4 ---------------------------------------------------------------- the star map: real worlds
    async () => {
      await card('5 · Real stars, real planets', 'Upgrade your engine and fly to the Moon, Europa, Proxima b, TRAPPIST-1e and LHS 1140 b. Sizes, gravity and temperatures come from NASA data.', 4.5, 'CHAPTER');
      await ev(() => { const g = __game; g.profile.ship.engine = 3; g.profile.ship.tank = 2; g.give('fuelcell', 12, true); });
      await panel('mapPanel', 4);
      const W = [['moon', 'The Moon: grey, airless, low gravity. Earth hangs in the sky.'], ['europa', 'Europa: an ice shell with cracks, and Jupiter huge in the sky.'], ['proxima', 'Proxima b: red sun, lava seas, the nearest star to us.'], ['trappist1e', 'TRAPPIST-1e: rocky shores and its sister planets in the sky.'], ['lhs1140b', 'LHS 1140 b: frozen canyons and seas on a heavy world.']];
      for (const [id, txt] of W) {
        await tag(`Flying to ${id === 'moon' ? 'the Moon' : id}`);
        await fly(id);
        await cap(txt);
        await beh('wander', { rate: 0.35, run: true }); await play(6, 3);
        await beh('pan', { rate: 0.35, pitch: 0.08 }); await play(4, 2);
        await beh(null);
      }
      await cap('');
    },
    // 5 ---------------------------------------------------------------- the final mission
    async () => {
      await card('6 · The final mission', 'Forge the parts of an antimatter trap, fill two antimatter cells and build the Galaxy drive. Then cross 2.5 million light years to Andromeda.', 4.5, 'CHAPTER');
      await book('_final', null, 4);
      await ev(() => { const g = __game; g.profile.ship.engine = 4; g.give('fuelcell', 12, true); });
      for (const [id, txt] of [['glass', 'Andromeda: the Crystal world'], ['tide', 'The Tide world: one big ocean with islands'], ['ring', 'The Ring world: golden dunes under huge rings']]) {
        await tag(txt.split(':')[0]); await fly(id); await cap(txt);
        await beh('pan', { rate: 0.35 }); await play(5, 2);
        await beh('wander', { rate: 0.3, run: true }); await play(4, 3);
      }
      await beh(null); await cap('');
    },
    // 6 ---------------------------------------------------------------- ship builder + station
    async () => {
      await card('7 · Ship builder and space station', 'Design your own ship part by part: faster ships use less fuel, big tanks fly further. Then build a station in orbit.', 4, 'CHAPTER');
      await fly('mars');
      await book('_yard', null, 5);
      await tag('Space station');
      await ev(() => { const g = __game; g.profile.station = { made: Date.now(), over: 'mars' }; g.enterStation(true); });
      await play(0.5, 1); await ev(() => { __game.pending(); __game.pending(); });
      await cap('Your own station above the planet: no monsters, low gravity, a free fuel cell every day.');
      await beh('pan', { rate: 0.3, pitch: -0.1 }); await play(10, 2);
      await ev(() => { __D.set(null); __game.leaveStation(true); });
      await play(0.5, 1); await ev(() => { __game.pending(); __game.pending(); });
      await cap('');
    },
    // 7 ---------------------------------------------------------------- play together
    async () => {
      await card('8 · Play together', 'Leaderboards, clans, a market with real players, base visits and team raids. Plus the Friends\' camp, team worlds, chat and Star Kart races.', 4.5, 'CHAPTER');
      for (const s of ['board', 'clan', 'market', 'bases']) await book('_social', s, 4);
      await tag("Visiting Dash's base");
      await ev(() => { const g = __game; g.visitBase(g.G.sampleBase()); });
      await play(0.5, 1); await ev(() => { __game.pending(); __game.pending(); });
      await cap('Walk around other pilots\' bases for ideas, and leave a like.');
      await beh('pan', { rate: 0.4 }); await play(8, 2);
      await ev(() => { __D.set(null); __game.leaveVisit(); });
      await play(0.5, 1);
      await tag('Raid');
      await cap('A raid: creatures attack your home. Beat them all in time (with your team online).');
      await ev(() => { const g = __game; g.state.won = true; g.social.startRaid(1, 'me'); __D.closeAll(); });
      await eyes(true); await beh('fight', { only: 'teamRaid' }); await play(10, 4, "!__game.adv.enemies.some(e => e.teamRaid && e.hp > 0)"); await killAll('teamRaid'); await play(1, 1); await eyes(false);
      await beh(null); await play(2, 1); await ev(() => __D.closeAll());
      await cap('');
    },
    // 8 ---------------------------------------------------------------- every day
    async () => {
      await card('9 · Something new every day', 'Daily and weekly jobs, a daily gift streak, the free season road, badges, lucky crates, 36 treasures and suits to win.', 4.5, 'CHAPTER');
      await book('_quests', null, 4.5); await book('_season', null, 4.5); await book('_badges', null, 5); await book('_treasures', null, 4.5); await book('_looks', null, 4.5);
      await cap('');
    },
    // 9 ---------------------------------------------------------------- photo mode
    async () => {
      await card('10 · Photo mode', 'Press P: the game holds still. Swing the camera, pick a look and a frame, save the picture.', 3.5, 'CHAPTER');
      await ev(() => { const g = __game; g.photo.toggle(true); });
      for (const lk of ['warm', 'cool', 'old']) {
        await ev((lk) => { const b = document.querySelector(`#photoBar [data-l="${lk}"]`); if (b) b.click(); }, lk);
        await play(2.2, 1);
        await ev(() => { const k = __game.keys; k.add('ArrowLeft'); });
      }
      await ev(() => { __game.keys.delete('ArrowLeft'); __game.photo.toggle(false); });
    },
    // 10 ---------------------------------------------------------------- NEW: your own planet
    async () => {
      await card('11 · NEW: Your own planet', 'Explore the six starting worlds and wild space opens: planets nobody owns yet. Conquer one, name it, shape it from scratch, build your base and let other pilots visit.', 6, 'NEW IN VERSION 40');
      await tag('Wild space');
      await book('_wild', null, 4, () => { const g = __game; for (const id of ['mars', 'moon', 'europa', 'proxima', 'trappist1e', 'lhs1140b']) g.profile.visited[id] = true; g.renderBook(); });
      await cap('Wild space is on the star map: five unclaimed planets, plus planets other pilots have shared.');
      await ev(() => { const g = __game; g.profile.ship.engine = 3; g.give('fuelcell', 12, true); });
      await panel('mapPanel', 4.5);
      const wid = await ev(() => __game.wilds.unclaimed()[0].id);
      await tag('Wild world 1');
      await fly(wid);
      await cap('Nobody owns this planet. Its guardians are waiting.');
      await beh('pan', { rate: 0.4 }); await play(4, 2);
      await beh(null);
      await book('_wild', null, 3);
      await ev(() => { __D.closeAll(); __game.wilds.startClaim(); });
      await tag('Conquer it');
      await cap('Three waves of guardians. The last one has the big Planet guardian.');
      await eyes(true);
      await beh('fight', { only: 'guard' });
      for (let w = 0; w < 6 && !(await ev(() => !!__game.look.planet.mine)); w++) {
        if (!(await ev(() => !!__game.wilds.fight))) await ev(() => __game.wilds.startClaim());
        await play(7, 3, "!__game.adv.enemies.some(e => e.guard && e.hp > 0)");
        await killAll('guard');
        await play(1, 1);
        if (await ev(() => !!__game.wilds.fight)) { await ev(() => __game.wilds.update(4)); await play(1.5, 1); }
      }
      console.log('claimed', await ev(() => !!__game.look.planet.mine));
      await beh(null); await eyes(false);
      await cap('The planet is yours! Now the planet maker: give it a name and shape it from scratch.');
      await play(2.5, 1);
      await ev(() => { __game.G.openBook('_wild'); });
      await play(1.5, 1);
      const picks = [['Kind of land', 'Golden dunes', 'Kind of land: nine kinds, from red deserts to ocean islands.'], ['Ground colour', 'Teal', 'Ground colour'], ['Sky colour', 'Pink', 'Sky colour'], ['In the sky', 'Huge rings', 'What hangs in the sky: moons, huge rings or a galaxy'], ['Mountains', 'Tall', 'Mountains, from flat to huge'], ['Seas', 'Water seas', 'Water seas, lava seas or none'], ['Gravity', 'Light', 'Gravity: light means big jumps'], ['Rare ore', 'Gold', 'Which rare ore is in the ground'], ['How much ore', 'Loads', 'And how much of it']];
      await ev(() => { const i = document.getElementById('mkName'); i.value = ''; i.dispatchEvent(new Event('input')); });
      for (const ch of 'Maple Moon') { await ev((ch) => { const i = document.getElementById('mkName'); i.value += ch; i.dispatchEvent(new Event('input')); }, ch); await hold(0.12); }
      for (const [row, txt, say] of picks) {
        await cap(say);
        await ev(([row, txt]) => { const r = [...document.querySelectorAll('.mkRow')].find(x => x.querySelector('b').textContent === row); [...r.querySelectorAll('button')].find(b => b.textContent === txt).click(); }, [row, txt]);
        await hold(1.6);
      }
      await cap('Save, and the planet is made again with your choices.');
      await ev(() => document.getElementById('mkSave').click());
      await ev(() => { __D.closeAll(); const g = __game; g.pending(); g.pending(); g.pending(); });
      await tag('Maple Moon');
      await cap('Maple Moon: teal hills, a pink sky, huge rings, light gravity and lots of gold.');
      await beh('pan', { rate: 0.35, pitch: 0.12 }); await play(10, 2);
      await beh('wander', { rate: 0.3, run: true }); await play(5, 3);
      await cap('Build your base here, like on any world. Everything near your Home flag is your base.');
      await ev(() => { const g = __game, p = g.player.pos, fx = Math.floor(p.x) + 8, fz = Math.floor(p.z); g.state.flag = { x: fx, y: g.world.surfaceY(fx, fz + 5) + 1, z: fz + 5, name: 'Home' }; g.world.set(fx, g.world.surfaceY(fx, fz + 5) + 1, fz + 5, g.B.FLAG, true); __D.set('build', { list: __D.house(fx, fz, 3), per: 0.012, at: [fx, g.world.surfaceY(fx, fz) + 2, fz] }); });
      await play(8, 1);
      await beh(null);
      await cap('Share your planet (online). Other pilots see it on their star map.');
      await ev(() => { const g = __game; g.wilds.share(g.look.planet.id); });
      await play(1, 1);
      await book('_wild', null, 4);
      await tag("Dash's planet");
      await fly('wilddash');
      await cap("Visit other pilots' planets: Sunny Rock by Dash. Their colours, their base, and rich gold to mine.");
      await beh('pan', { rate: 0.4 }); await play(6, 2);
      await eyes(true); await beh('dig', { pitch: -0.9 }); await play(7, 3); await eyes(false);
      await tag("Nova's planet");
      await fly('wildnova');
      await cap("Pink Peaks by Nova: tall crystal mountains, huge rings, low gravity.");
      await beh('wander', { rate: 0.3, run: true }); await play(8, 3);
      await beh('pan', { rate: 0.3, pitch: 0.15 }); await play(6, 2);
      await beh(null); await cap('');
    },
    // 11 ---------------------------------------------------------------- the end
    async () => {
      await tag('');
      await card('Stranded', 'Mine, build, fight, fly to real planets, then conquer and shape a world of your own. See you out in wild space!', 8, 'THANKS FOR WATCHING');
    },
  ];
  // a scene filmed on its own starts with the ship fixed
  const prep = () => ev(() => { const g = __game; if (g.state.won) return; for (const p of ['patch', 'engine', 'fueltank', 'computer']) g.state.fixed[p] = true; g.state.won = true; g.state.arrived = true; g.renderGoal(); });
  if (PART) { await ev(() => __D.speed('')); await card('Stranded', PART.sub, 6, `THE TOUR · PART ${PART.n} OF ${PART.of}`); await card(PART.title, PART.what, 4, `PART ${PART.n}`); }
  for (scene = FROM; scene <= Math.min(TO, SCENES.length - 1); scene++) {
    if (scene > 0) await prep();
    try { await SCENES[scene](); } catch (e) { console.log('SCENE ERROR', scene, e.message); errs.push(`scene ${scene}: ${e.message}`); await ev(() => { __D.set(null); __D.uncard(); __D.closeAll(); }).catch(() => { }); }
    log(`scene ${scene} done`);
  }
  if (PART && PART.next) await card(`Next: Part ${PART.n + 1}`, PART.next, 5, 'THE TOUR');
  fs.writeFileSync(`${OUT}/${process.env.NAME || 'tour'}-captions.json`, JSON.stringify(CAPS, null, 1));
  console.log('ERR', errs.join('\n') || 'none');
  await browser.close();
  const name = process.env.NAME || 'tour';
  execSync(`ffmpeg -y -loglevel error -framerate ${FPS} -i ${FR}/%06d.jpg -c:v libx264 -pix_fmt yuv420p -crf 24 -preset veryfast -movflags +faststart ${OUT}/${name}.mp4`);
  console.log('VIDEO', `${OUT}/${name}.mp4`, fs.statSync(`${OUT}/${name}.mp4`).size, 'frames', n, 'seconds', (n / FPS).toFixed(0));
})();
