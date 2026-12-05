// Checks every sound: each effect, creature call, engine and world sound must make a real sound
// (mixed offline and measured), and the game must run with no errors on a computer and a phone.
// Run: node test/sound.js
const { chromium, devices } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../dist/play.html');
const peak = (b64) => { const b = Buffer.from(b64, 'base64'); let p = 0, sum = 0, n = 0; for (let i = 44; i + 1 < b.length; i += 2) { const v = Math.abs(b.readInt16LE(i)) / 32768; if (v > p) p = v; sum += v * v; n++; } return { peak: p, rms: Math.sqrt(sum / Math.max(1, n)) }; };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  let bad = 0;
  for (const [label, opts] of [['computer', { viewport: { width: 1280, height: 760 } }], ['phone', { ...devices['iPhone 13'] }]]) {
    const ctx = await browser.newContext(opts); const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/WebGL|GPU|context/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
    await page.goto(url + (label === 'phone' ? '?touch' : '?desktop'));
    await page.waitForTimeout(1500);
    await page.evaluate(() => { __game.start(); });
    await page.evaluate(() => __game.pending());
    await page.waitForTimeout(4000);
    // walk a little, open and close panels, change settings
    const st = await page.evaluate(async () => {
      const g = __game; g.keys.add('KeyW'); await new Promise(r => setTimeout(r, 1500)); g.keys.delete('KeyW');
      g.openPanel('setPanel'); const rows = [...document.querySelectorAll('#setBody .setrow span')].map(s => s.textContent);
      const w = document.querySelector('#setBody input[data-k="world"]'); w.value = 40; w.oninput();
      g.closePanels(); g.openPanel('bookPanel'); g.closePanels();
      return { rows, world: JSON.parse(localStorage.getItem('stranded-settings-v1') || '{}').world };
    });
    console.log(label, 'settings rows:', st.rows.join(' | '), ' world saved:', st.world);
    if (!st.rows.includes('Music') || !st.rows.includes('Effects') || !st.rows.includes('World sounds')) { bad++; console.log('  MISSING SLIDER'); }
    if (errs.length) { bad++; console.log('  ERRORS', errs.slice(0, 5)); } else console.log('  no errors');
    if (label === 'phone') { await ctx.close(); continue; }
    // every sound, one by one, mixed offline and measured
    const names = await page.evaluate(() => Object.keys(__sound.sfx));
    const quiet = [];
    for (const n of names) {
      const args = n === 'loop' ? ['rover', true, 0.6] : n === 'voice' ? ['hopper'] : [];
      const b64 = await page.evaluate(([n, args]) => __sound.render([[0.05, 'sfx.' + n, args]], n === 'arrive' || n === 'launch' || n === 'warp' ? 4.5 : 2, { sound: 0.5 }), [n, args]);
      const m = peak(b64); if (m.peak < 0.005) quiet.push(n);
    }
    console.log('effects checked:', names.length, quiet.length ? 'SILENT: ' + quiet.join(',') : 'all make sound');
    if (quiet.length) bad++;
    const voices = ['hopper', 'crab', 'jelly', 'snail', 'mole', 'puff', 'fish', 'moth', 'beetle', 'bunny', 'robot', 'ray', 'biter', 'roller', 'spitter', 'bat', 'imp', 'pet', 'animal', 'villager'];
    const vq = [];
    for (const v of voices) { const m = peak(await page.evaluate((v) => __sound.render([[0.05, 'voice', [v]]], 2, { sound: 0.5 }), v)); if (m.peak < 0.003) vq.push(v); }
    console.log('creature calls checked:', voices.length, vq.length ? 'SILENT: ' + vq.join(',') : 'all make sound'); if (vq.length) bad++;
    const worlds = ['mars', 'moon', 'europa', 'proxima', 'trappist1e', 'lhs1140b', 'glass', 'tide', 'ring', 'camp', 'station'];
    const wq = [];
    for (const w of worlds) {
      const log = [[0.01, 'setAmbience', [w]]]; for (let t = 0.02; t < 6; t += 1 / 24) log.push([t, 'updateWorld', [{ dt: 1 / 24, night: true, rain: w === 'trappist1e' }]]);
      const m = peak(await page.evaluate(([log]) => __sound.render(log, 6, { world: 0.7 }), [log]));
      console.log('  world', w.padEnd(11), 'loudness', m.rms.toFixed(4), 'peak', m.peak.toFixed(3));
      if (m.rms < 0.0015) wq.push(w);
    }
    console.log('world sounds:', wq.length ? 'TOO QUIET: ' + wq.join(',') : 'every world has its own sound'); if (wq.length) bad++;
    for (const k of ['rover', 'kart', 'boat', 'cart', 'fly']) { const log = []; for (let t = 0.02; t < 2; t += 0.1) log.push([t, 'setLoop', [k, true, 0.7]]); const m = peak(await page.evaluate(([log]) => __sound.render(log, 2.2, { sound: 0.5 }), [log])); console.log('  engine', k, m.rms.toFixed(4)); if (m.rms < 0.002) { bad++; console.log('  TOO QUIET'); } }
    await ctx.close();
  }
  await browser.close();
  console.log(bad ? `FAILED (${bad})` : 'ALL SOUND CHECKS PASSED');
  process.exit(bad ? 1 : 0);
})();
