// A short video WITH sound showing the main sounds of the game.
// The film is made one picture at a time; every sound call is written down with the film clock and
// mixed afterwards (audio.js renderSoundLog), then joined to the pictures. Run: node test/filmsound.js
// -> film/sounds.mp4   Env: FROM / TO scene numbers to film only some, NAME for the output name.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const OUT = path.resolve(__dirname, '../film');
const NAME = process.env.NAME || 'sounds';
const FR = OUT + '/' + NAME;
const FPS = 24;
const FROM = +(process.env.FROM || 0), TO = +(process.env.TO || 99);
fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });
// the bot and the in-page director from the tour film
const wsrc = fs.readFileSync(path.resolve(__dirname, 'walkthrough.js'), 'utf8');
const BOT = wsrc.slice(wsrc.indexOf('const BOT = () => {') + 'const BOT = '.length, wsrc.indexOf('\n};\n\n(async') + 2);
const fsrc = fs.readFileSync(path.resolve(__dirname, 'film40.js'), 'utf8');
const DIRECTOR = fsrc.slice(fsrc.indexOf('const DIRECTOR = () => {') + 'const DIRECTOR = '.length, fsrc.indexOf('\n};\n\n(async') + 2);

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(fs.readFileSync(path.resolve(__dirname, 'fakeclaude.js'), 'utf8'));
  await p.goto('file://' + path.resolve(__dirname, '../dist/play.html') + '?desktop&shot&film&god&weather', { timeout: 90000 });
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('stranded-settings-v1', JSON.stringify({ quality: 'low', sound: 0.45, music: 0.35, world: 0.85 })); localStorage.setItem('stranded-pilot', 'Maaz'); });
  await p.reload({ timeout: 90000 });
  await p.evaluate(() => { __game.profile.pilotName = 'Maaz'; __sound.record(true); document.getElementById('playBtn').click(); });
  await p.evaluate(() => { const g = __game; g.profile.guide = 99; for (let i = 0; i < 120; i++) g.frame(1 / 24, true); });
  await p.evaluate(`(${BOT})()`);
  await p.evaluate(`(${DIRECTOR})()`);
  // start the sound list fresh: the world sound and music as the film begins
  await p.evaluate(() => { __sound.record(true); __sound.time(0); const g = __game; g.unlockAll(); g.closePanels(); __D.closeAll(); g.state.won = true; g.state.arrived = true; });
  const cdp = await p.context().newCDPSession(p);
  let n = 0;
  const t0 = Date.now();
  const ev = (f, a) => p.evaluate(f, a);
  const grab = async () => { const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 82, optimizeForSpeed: true }); fs.writeFileSync(`${FR}/${String(n++).padStart(6, '0')}.jpg`, Buffer.from(r.data, 'base64')); };
  const hold = async (sec, sound) => {
    await ev(([t, s]) => { __sound.time(t); __game.frame(1 / 24); if (s) __sound.sfx[s](); }, [n / FPS, sound || null]); await grab();
    const last = `${FR}/${String(n - 1).padStart(6, '0')}.jpg`;
    for (let i = 1; i < Math.round(sec * FPS); i++) fs.copyFileSync(last, `${FR}/${String(n++).padStart(6, '0')}.jpg`);
  };
  const play = async (sec, until) => {
    for (let i = 0; i < Math.round(sec * FPS); i++) {
      const done = await ev(([t, until]) => { __sound.time(t); __D.step(1 / 24); __game.frame(1 / 24); return until ? !!eval(until) : false; }, [n / FPS, until || null]);
      await grab();
      if (done) break;
    }
  };
  const card = async (title, sub, sec = 3, small) => { await ev(() => { __D.cap(''); __D.tag(''); }); await ev(([a, b, c]) => __D.card(a, b, c), [title, sub, small]); await hold(sec); await ev(() => __D.uncard()); };
  const cap = (s) => ev((s) => __D.cap(s), s);
  const tag = (s) => ev((s) => __D.tag(s), s);
  const beh = (name, a) => ev(([nm, a]) => __D.set(nm, a), [name, a || {}]);
  const key = (code) => ev((code) => { window.dispatchEvent(new KeyboardEvent('keydown', { code })); window.dispatchEvent(new KeyboardEvent('keyup', { code })); }, code);
  const killAll = (only) => ev((only) => { const g = __game; for (const e of [...g.adv.enemies]) if (!only || e[only]) g.adv.strike(e, 1e9, 'film'); }, only || null);
  const fly = async (id) => {
    await ev((t) => __sound.time(t), n / FPS);
    await ev((id) => { const g = __game; g.give('fuelcell', 8, true); __D.set(null); g.travel(id); }, id);
    await play(2.2);
    await ev(() => { const g = __game; g.pending(); g.pending(); g.pending(); });
    await play(2.4);
    await ev(() => __D.closeAll());
  };
  const log = (s) => console.log(`[${((Date.now() - t0) / 60000).toFixed(1)}m] frames ${n} (${(n / FPS).toFixed(1)} s) ${s}`);
  // in-page helpers for this film
  await ev(() => {
    const g = __game, D = __D;
    // put blocks of different kinds down one by one, each with its own sound
    D.B.lay = (dt, a) => {
      D.t += dt;
      if (D.t > 0.45 && a.list.length) { D.t = 0; const [x, y, z, id, mat] = a.list.shift(); g.world.set(x, y, z, id, true); g.sfx.place(mat); g.swingArm && g.swingArm(); }
      if (a.at) D.lookAt(a.at[0], a.at[1], a.at[2], dt);
    };
    // drive the kart round the track
    D.B.kart = (dt, a) => { const r = g.race, me = r.me, T = r.T; if (!me || !T) return; const q = T.P[(me.idx + 12) % T.P.length]; let w = Math.atan2(q.x - me.x, q.z - me.z) - me.h; w = Math.atan2(Math.sin(w), Math.cos(w)); const e = (c, d) => window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })); e('KeyW', true); e('KeyA', w > 0.08 || a.drift); e('KeyD', w < -0.08 && !a.drift); e('ShiftLeft', !!a.drift); };
    // somewhere with open water close to the player
    D.water = () => {
      const lv = g.water && g.water.level; if (lv == null) return null; const p = g.player.pos;
      for (let r = 4; r < 120; r += 2) for (let a = 0; a < 6.28; a += 0.3) { const x = Math.floor(p.x + Math.cos(a) * r), z = Math.floor(p.z + Math.sin(a) * r); if (g.world.surfaceY(x, z) < lv - 2.5 && g.world.surfaceY(x + 3, z) < lv - 2.5 && g.world.surfaceY(x, z + 3) < lv - 2.5) return { x: x + 0.5, z: z + 0.5, lv }; }
      return null;
    };
    // the way to face for a long run of open water
    D.seaYaw = (x, z, lv) => { let best = 0, bestN = -1; for (let a = 0; a < 6.28; a += 0.2) { let k = 0; for (let r = 2; r < 24; r++) { if (g.world.surfaceY(Math.floor(x - Math.sin(a) * r), Math.floor(z - Math.cos(a) * r)) < lv - 1.5) k++; else break; } if (k > bestN) { bestN = k; best = a; } } return best; };
  });

  const SCENES = [
    // 0 ------------------------------------------------------------ title
    async () => { await card('Stranded · Sounds', 'Every sound is made by the game itself, in its own style. Turn your sound on.', 3.5, 'VERSION 41'); },
    // 1 ------------------------------------------------------------ Mars wind and footsteps
    async () => {
      await tag('Mars'); await cap('Mars: dry wind in gusts, sand hissing past, footsteps on red dirt and sand.');
      await beh('wander', { rate: 0.2, run: true }); await play(7);
    },
    // 2 ------------------------------------------------------------ digging and placing
    async () => {
      await cap('Every block sounds like what it is made of: rock, sand, ice, metal, glass, brick.');
      await beh('dig', { pitch: -1.1, every: 2.2 }); await play(5.5);
      await ev(() => { const g = __game, D = __D, B = g.B, p = g.player.pos, yaw = g.player.yaw; const fx = Math.floor(p.x - Math.sin(yaw) * 3), fz = Math.floor(p.z - Math.cos(yaw) * 3), y = g.world.surfaceY(fx, fz) + 1;
        const kinds = [[B.STONE, 'stone'], [B.METAL, 'metal'], [B.GLASS, 'glass'], [B.ICE, 'ice'], [B.BRICK, 'brick'], [B.DUST, 'sand'], [B.LAMP, 'glass'], [B.METAL, 'metal']];
        D.set('lay', { list: kinds.map(([id, m], i) => [fx + (i % 4) - 1, y + Math.floor(i / 4), fz, id, m]), at: [fx + 0.5, y + 0.5, fz + 0.5] }); });
      await play(4);
    },
    // 3 ------------------------------------------------------------ rover
    async () => {
      await cap('The Rover starts up and growls louder the faster you drive.');
      await key('KeyV'); await beh('wander', { rate: 0.12 }); await play(6);
      await key('KeyV'); await beh(null);
    },
    // 4 ------------------------------------------------------------ forge
    async () => {
      await cap('The Forge: hammer on hot metal, then a hiss as it cools.');
      await ev(() => { __D.closeAll(); __game.openPanel('forgePanel'); });
      await hold(2.6, 'forge'); await ev(() => __D.closeAll());
    },
    // 5 ------------------------------------------------------------ waves
    async () => {
      await tag('Mars · waves'); await cap('Waves: each kind of creature has its own call. Hits and knock-outs sound different too.');
      await ev(() => { const g = __game; g.state.hp = 20; g.adv.startWave(); });
      await beh('fight', { only: 'wave' }); await play(8);
      await killAll(); await beh(null); await play(1.5); await ev(() => __D.closeAll());
    },
    // 6 ------------------------------------------------------------ dragon
    async () => {
      await tag('Mars · dragon'); await cap('Every dragon has its own roar. Listen for the wing beats and the fireballs.');
      await ev(() => { const g = __game; for (const e of [...g.adv.enemies]) g.adv.strike(e, 1e9, 'film'); g.jumpWave(49); g.state.hp = 20; g.adv.startWave(); __D.closeAll(); });
      await beh('fight', {}); await play(9, "!__game.adv.enemies.some(e => e.boss && e.hp > 0)");
      await killAll(); await play(3); await killAll(); await beh(null); await play(1); await ev(() => __D.closeAll());
    },
    // 7 ------------------------------------------------------------ fly to Europa
    async () => {
      await tag('Flying'); await cap('Jumping between stars, then the thrusters as you come down on a new world.');
      await fly('europa');
      await ev(() => { const g = __game; g.state.clock = (g.adv.dayLength() || 840) * 0.1; });
      await tag('Europa'); await cap('Europa: cold wind, the ice creaking and cracking, a deep hum from the sea below.');
      await beh('wander', { rate: 0.15 }); await play(7); await beh(null);
    },
    // 8 ------------------------------------------------------------ sea world: rain, waves, water, boat
    async () => {
      await fly('trappist1e');
      await ev(() => { const g = __game; g.state.clock = (g.adv.dayLength() || 840) * 0.1; });
      await tag('TRAPPIST-1e'); await cap('The sea world: rain, waves on the shore and odd little birds.');
      await beh('pan', { rate: 0.25, pitch: 0.02 }); await play(4.5);
      const w = await ev(() => __D.water());
      if (w) {
        await cap('Jump in: a splash, and under the water everything goes dull and bubbly.');
        await ev((w) => { const g = __game, p = g.player.pos; __D.set(null); p.x = w.x; p.z = w.z; p.y = w.lv + 2.5; g.player.vel.y = -8; g.player.pitch = -0.4; }, w);
        await play(3.5);
        await cap('Boats have their own motor and the water rushing past.');
        await ev((w) => { const g = __game, p = g.player.pos; p.y = w.lv + 0.2; g.player.pitch = -0.6; const o = { x: p.x, y: w.lv + 1.8, z: p.z }, d = { x: -Math.sin(g.player.yaw) * 0.5, y: -0.85, z: -Math.cos(g.player.yaw) * 0.5 }; g.give('boat', 1, true); g.mach.startBoat(o, d); g.player.yaw = __D.seaYaw(p.x, p.z, w.lv); g.player.pitch = -0.05; }, w);
        await ev(() => __game.keys.add('KeyW')); await beh(null); await ev(() => __game.keys.add('KeyW'));
        await play(5); await ev(() => { __game.keys.delete('KeyW'); __game.mach.getOff(); }); await beh(null);
      }
    },
    // 9 ------------------------------------------------------------ Star Kart
    async () => {
      await ev(() => { __D.closeAll(); }); await tag('Star Kart'); await cap('Star Kart: countdown, engine, drifts and boosts.');
      await ev(() => { document.getElementById('raceBtn').click(); }); await play(0.3);
      await ev(() => document.getElementById('rBots').click()); await ev(() => { const pz = document.getElementById('pause'); if (pz) pz.classList.add('hide'); }); await play(0.3);
      await play(2.5);
      await beh('kart', {}); await play(5);
      await beh('kart', { drift: true }); await play(1.6);
      await beh('kart', {}); await play(3);
      await beh(null);
      await ev(() => { window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' })); const q = document.getElementById('rQuit'); if (q) q.click(); });
      await play(0.5);
    },
    // 10 ----------------------------------------------------------- menus and the new sliders
    async () => {
      await ev(() => { __D.closeAll(); const t = document.getElementById('title'); if (t) t.classList.add('hide'); });
      await tag('Menus'); await cap('Buttons tap, the book turns its pages. New in Settings: Music, Effects and World sounds.');
      await ev(() => { __game.openPanel('bookPanel'); }); await hold(1.6, 'page');
      await ev(() => { __D.closeAll(); __game.openPanel('setPanel'); }); await hold(2.8, 'open');
      await ev(() => __D.closeAll());
      await card('Stranded', 'Wind, sea, ice, creatures, dragons, engines and menus: all made by the game, no sound files.', 3);
    },
  ];
  for (let i = FROM; i < Math.min(TO + 1, SCENES.length); i++) { try { await SCENES[i](); } catch (e) { console.log('scene', i, 'failed:', e.message); } log('scene ' + i + ' done'); }
  const dur = n / FPS;
  const counts = await ev(() => { const L = __sound.log(), c = {}; for (const [, nm] of L) c[nm] = (c[nm] || 0) + 1; return c; });
  console.log('sound calls:', JSON.stringify(counts));
  const b64 = await ev(([d]) => __sound.render(__sound.log(), d, { sound: 0.45, music: 0.35, world: 0.85 }), [dur]);
  fs.writeFileSync(`${OUT}/${NAME}.wav`, Buffer.from(b64, 'base64'));
  execSync(`ffmpeg -y -loglevel error -framerate ${FPS} -i ${FR}/%06d.jpg -i ${OUT}/${NAME}.wav -c:v libx264 -preset veryfast -crf 23 -pix_fmt yuv420p -c:a aac -b:a 160k -shortest -movflags +faststart ${OUT}/${NAME}.mp4`);
  console.log('wrote', `${OUT}/${NAME}.mp4`, dur.toFixed(1) + ' s', errs.length ? 'ERRORS: ' + errs.slice(0, 5).join(' | ') : 'no page errors');
  await browser.close();
})();
