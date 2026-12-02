// Game feel: a short slow motion when a boss falls, a tiny pause when a creature is knocked
// out, the view kicks and shakes on big moments, and rare ore sparkles and chimes when it
// comes into view (and when you dig it out).
import * as THREE from 'three';
import { B } from './blocks.js';

export function createJuice(G) {
  let slowT = 0, slowLen = 1, slowK = 1, stop = 0, kick = 0, kickBase = null;
  let scanT = 1, lastChime = -99, clock = 0;
  const seen = new Set();
  const RARE = new Set([B.GOLD, B.CRYSTAL, B.SALT, B.YELLOWSTONE, B.GREENSTONE].filter(x => x !== undefined));
  const GOLDS = [new THREE.Color(0xffe27a), new THREE.Color(0xffffff), new THREE.Color(0xffc23a)];
  const PURPLES = [new THREE.Color(0xd8a0ff), new THREE.Color(0xffffff), new THREE.Color(0x9a5aff)];
  const on = (k) => G.feel(k);

  // the game clock: everything that moves uses this
  function scale(dt) {
    clock += dt;
    if (G.photoOn && G.photoOn()) return 0;
    if (stop > 0) { stop -= dt; return dt * 0.08; }
    if (slowT > 0) {
      slowT -= dt;
      const left = slowT / slowLen, k = left < 0.25 ? 1 - (1 - slowK) * (left / 0.25) : slowK;   // ease back to normal speed
      return dt * k;
    }
    return dt;
  }
  function slowMo(len = 1.4, k = 0.25) { if (!on('slow')) return; slowT = slowLen = len; slowK = k; }
  function punch(deg) { if (on('shake')) kick = Math.max(kick, deg); }
  function onKill(e) {
    if (e.boss) { slowMo(2.4, 0.18); G.shake(0.55); punch(14); }
    else if (e.mini || e.big) { slowMo(1.3, 0.3); G.shake(0.32); punch(8); }
    else { if (on('slow')) stop = 0.07; G.shake(0.07); }
  }
  function onHurt(dmg, why) { if (why === 'air' || why === 'food') return; G.shake(Math.min(0.32, 0.06 + dmg * 0.035)); }
  function sparkle(x, y, z, purple) {
    G.sfx.sparkle();
    G.bits.burst(x, y + 0.2, z, purple ? PURPLES : GOLDS);
  }
  // a rare block was dug out
  function broke(id, x, y, z) { if (RARE.has(id)) { sparkle(x, y, z, id === B.CRYSTAL); seen.add(`${x},${y},${z}`); } }
  function exposed(w, x, y, z) { return !w.solid(x + 1, y, z) || !w.solid(x - 1, y, z) || !w.solid(x, y + 1, z) || !w.solid(x, y - 1, z) || !w.solid(x, y, z + 1) || !w.solid(x, y, z - 1); }
  function update(dt) {
    // camera kick (a quick zoom in that settles back)
    if (kick > 0 || kickBase !== null) {
      const cam = G.camera;
      if (kickBase === null) kickBase = cam.fov;
      kick = Math.max(0, kick - dt * 22);
      cam.fov = kickBase - kick; cam.updateProjectionMatrix();
      if (kick <= 0) { cam.fov = kickBase; cam.updateProjectionMatrix(); kickBase = null; }
    }
    // rare ore coming into view
    scanT -= dt;
    if (scanT > 0 || !G.active() || !on('sparkle')) return;
    scanT = 0.6;
    if (clock - lastChime < 4) return;
    const w = G.world, p = G.player.pos, px = Math.floor(p.x), py = Math.floor(p.y + 1), pz = Math.floor(p.z), R = 6;
    let best = null, bd = 1e9;
    for (let x = -R; x <= R; x++) for (let y = -4; y <= 4; y++) for (let z = -R; z <= R; z++) {
      const X = px + x, Y = py + y, Z = pz + z, id = w.get(X, Y, Z);
      if (!RARE.has(id)) continue;
      const k = `${X},${Y},${Z}`; if (seen.has(k)) continue;
      const d = x * x + y * y + z * z; if (d < bd && exposed(w, X, Y, Z)) { bd = d; best = [X, Y, Z, id, k]; }
    }
    if (!best) return;
    const [X, Y, Z, id, k] = best;
    // only nearby blocks you can actually see from where you stand
    const eye = new THREE.Vector3(p.x, p.y + 1.6, p.z), to = new THREE.Vector3(X + 0.5, Y + 0.5, Z + 0.5);
    const dir = to.clone().sub(eye), len = dir.length(); dir.normalize();
    const h = w.raycast(eye, dir, len + 1);
    if (!h || h.x !== X || h.y !== Y || h.z !== Z) return;
    seen.add(k); lastChime = clock;
    sparkle(X, Y + 0.5, Z, id === B.CRYSTAL);
    if (seen.size > 4000) seen.clear();
  }
  const reset = () => { seen.clear(); slowT = 0; stop = 0; };
  return { scale, slowMo, onKill, onHurt, broke, update, reset, get slow() { return slowT > 0; }, RARE };
}
