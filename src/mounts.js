// Rideable creatures: every world has one wild kind. Feed it its favourite food a few
// times to tame it, keep a Saddle in your bag, then Use it to climb on. Each one rides
// differently: fast runners, big jumpers, and gliders that float down slowly.
import { aliasable } from './planets.js';
import * as THREE from 'three';
import { ITEMS } from './blocks.js';
import { pixelBox as box, pixelAt as at } from './enemies.js';
import { hashf as hash } from './noise.js';
import { profile, saveProfile } from './profile.js';

export const MOUNTS = {
  mars: { name: 'Sand lizard', food: 'ice', feeds: 3, speed: 2.1, jump: 1.0, shape: 'four', c: ['#d8a860', '#f0d8a0', '#4a2a14'], note: 'Very fast on sand.' },
  moon: { name: 'Moon goat', food: 'rock', feeds: 3, speed: 1.5, jump: 2.0, shape: 'four', horns: true, c: ['#a8a8b0', '#e0e0e8', '#4a4a52'], note: 'Huge jumps.' },
  europa: { name: 'Ice whale', food: 'rawfish', feeds: 2, speed: 1.7, jump: 1.3, glide: true, shape: 'whale', c: ['#3a6a86', '#a8d8f0', '#1a3a4a'], note: 'Glides down slowly from high places.' },
  proxima: { name: 'Ember goat', food: 'crystal', feeds: 3, speed: 1.7, jump: 1.6, shape: 'four', horns: true, c: ['#7a2a2a', '#ff8a4a', '#3a0a0a'], note: 'Strong jumper, warm glow.' },
  trappist1e: { name: 'Sea glider', food: 'rawfish', feeds: 3, speed: 1.8, jump: 1.4, glide: true, shape: 'wing', c: ['#2a7a6a', '#8affd0', '#0a3a30'], note: 'Glides far from high places.' },
  lhs1140b: { name: 'Rock beetle', food: 'iron', feeds: 3, speed: 1.9, jump: 1.5, shape: 'beetle', c: ['#5a5a5e', '#a8a49a', '#2a2a2e'], note: 'Strong legs for the heavy ground.' },
  glass: { name: 'Glass deer', food: 'crystal', feeds: 3, speed: 2.0, jump: 1.5, shape: 'four', horns: true, c: ['#6a70c8', '#d8d0ff', '#2a2a6a'], note: 'Fast and light.' },
  tide: { name: 'Tide turtle', food: 'rawfish', feeds: 2, speed: 1.4, jump: 1.2, shape: 'beetle', c: ['#2a8ab0', '#e0f8ff', '#0a3a5a'], note: 'Slow but steady.' },
  ring: { name: 'Ring bird', food: 'gold', feeds: 2, speed: 1.9, jump: 1.6, glide: true, shape: 'wing', c: ['#b88a28', '#ffe8a0', '#5a3a08'], note: 'Glides on golden wings.' },
};
aliasable(MOUNTS);

function makeMount(id) {
  const M = MOUNTS[id] || MOUNTS.mars, [a, b, d] = M.c;
  const P = (i, j, k) => (hash(i, j, k) < 0.33 ? a : hash(i, j, k + 1) < 0.5 ? b : a);
  const root = new THREE.Group(), rig = { legs: [], wings: [] };
  const body = new THREE.Group(); root.add(body); rig.body = body;
  const eye = (f, i, j, fw) => f === 'front' && j === 2 && (i === 1 || i === fw - 2);
  if (M.shape === 'whale') {
    at(body, box(12, 10, 24, (f, i, j) => (f === 'bottom' ? b : j > 6 && f !== 'top' ? b : P(i, j, 3)), 'mw' + id), 0, 9, 0);
    at(body, box(10, 8, 6, (f, i, j, fw) => (eye(f, i, j, fw) ? '#101010' : f === 'front' && j > 5 ? b : P(i, j, 4)), 'mwh' + id), 0, 9, 14);
    const tail = at(body, box(14, 2, 5, () => d, 'mwt' + id), 0, 10, -14); rig.tail = tail;
    for (const s of [-1, 1]) { const fin = at(body, box(8, 2, 5, () => d, 'mwf' + id), s * 9, 6, 4); rig.wings.push(fin); fin.userData.s = s; }
  } else {
    const long = M.shape === 'four' ? 16 : 14;
    at(body, box(10, 8, long, (f, i, j) => (M.shape === 'beetle' && f === 'top' && i === 5 ? d : f === 'bottom' ? b : P(i, j, 5)), 'mb' + id + M.shape), 0, 11, 0);
    const head = at(body, box(7, 7, 7, (f, i, j, fw) => (eye(f, i, j, fw) ? '#101010' : f === 'front' && j === 5 ? d : P(i, j, 6)), 'mh' + id), 0, 15, long / 2 + 3);
    rig.head = head;
    if (M.horns) for (const s of [-1, 1]) at(head, box(2, 6, 2, () => d, 'mho' + id), s * 2.5, 6, -1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = box(3, 8, 3, (f, i, j) => (j > 6 ? d : P(i, j, 7)), 'ml' + id);
      const g = at(body, leg, sx * 3.5, 7, sz * (long / 2 - 2)); leg.position.y = -4 / 16; g.userData.p = sx * sz; rig.legs.push(g);
    }
    if (M.shape === 'four') { const tail = at(body, box(2, 2, 8, () => a, 'mt' + id), 0, 12, -long / 2 - 3); rig.tail = tail; }
    if (M.shape === 'wing') for (const s of [-1, 1]) { const w = at(body, box(14, 1, 10, (f, i, j) => ((i + j) % 4 === 0 ? b : a), 'mwg' + id), s * 11, 14, 0); w.userData.s = s; rig.wings.push(w); }
  }
  root.scale.setScalar(1.7);
  root.userData = { rig, kind: 'mount', height: 1.8 };
  return root;
}
function animateMount(m, t, moving) {
  const { rig } = m.userData;
  rig.legs.forEach(g => { g.rotation.x = Math.sin(t * 10) * 0.6 * moving * g.userData.p; });
  rig.wings.forEach(w => { w.rotation.z = Math.sin(t * (moving ? 7 : 2)) * (moving ? 0.45 : 0.15) * w.userData.s; });
  if (rig.tail) rig.tail.rotation.y = Math.sin(t * 3) * 0.25;
  rig.body.position.y = Math.abs(Math.sin(t * 10)) * 0.04 * moving;
}

export function createMounts(G, adv) {
  const { scene, sfx } = G;
  let wild = null, riding = false, t = 0;
  const W = () => G.look.planet.id;
  const info = () => MOUNTS[W()];
  const tamed = () => !!(profile.mounts && profile.mounts[W()]);
  const S = () => G.state;

  function ensure() {
    if (!info()) return;
    if (!S().mount) {
      const sp = adv.ringSpot(30, 45);
      S().mount = { x: sp.x, y: sp.y, z: sp.z, fed: 0 };
    }
    if (!wild) { const m = makeMount(W()); scene.add(m); wild = { m, dir: Math.random() * 6.28, turn: 0 }; }
  }
  function clear() { if (wild) scene.remove(wild.m); wild = null; if (riding) getOff(true); }
  const near = (r = 3.2) => wild && Math.hypot(S().mount.x - G.player.pos.x, S().mount.z - G.player.pos.z) < r && Math.abs(S().mount.y - G.player.pos.y) < 3;

  function use() {
    if (riding) { getOff(); return true; }
    if (!wild || !near()) return false;
    const M = info(), mt = S().mount;
    if (!tamed()) {
      if (G.has(M.food) < 1) { G.toast(`The ${M.name} sniffs your hands. It likes ${ITEMS[M.food].name}.`); return true; }
      G.take(M.food, 1); mt.fed = (mt.fed || 0) + 1;
      G.hearts(mt.x + 0.5, mt.y + 1.4, mt.z + 0.5); sfx.voice('animal'); sfx.eat();
      if (mt.fed >= M.feeds) {
        profile.mounts = profile.mounts || {}; profile.mounts[W()] = { at: Date.now() }; saveProfile();
        G.note('mount'); G.track('tame');
        G.banner(`You tamed the ${M.name}!`, G.has('saddle') ? 'Use it again to climb on.' : 'Make a Saddle in your bag (3 Metal sheets, 4 Rock), then Use it to ride.');
      } else G.toast(`The ${M.name} likes that! Feed it ${M.feeds - mt.fed} more.`);
      G.writeSave(); return true;
    }
    if (!G.has('saddle')) { G.toast(`Make a Saddle in your bag to ride the ${M.name}.`); return true; }
    getOn(); return true;
  }
  function getOn() {
    const p = G.player.pos, mt = S().mount;
    riding = true; p.x = mt.x; p.z = mt.z; p.y = mt.y + 0.1;
    G.toast(G.touch ? `Riding the ${info().name}! Tap Use to get off.` : `Riding the ${info().name}! Right click to get off.`);
    G.track('ride'); sfx.jump(); sfx.voice('animal');
  }
  function getOff(quiet) {
    riding = false;
    const mt = S().mount, p = G.player.pos;
    if (mt) { mt.x = p.x; mt.y = p.y; mt.z = p.z; }
    p.x += 1.2; G.player.vel.y = 2;
    if (!quiet) G.toast('You got off. It waits here for you.');
  }
  function update(dt) {
    t += dt;
    if (!info()) return;
    ensure();
    const mt = S().mount, p = G.player.pos;
    let mv = 0;
    if (riding) {
      mt.x = p.x; mt.y = p.y; mt.z = p.z;
      wild.m.position.set(p.x, p.y - 0.2, p.z);
      wild.m.rotation.y = G.player.yaw + Math.PI;
      mv = Math.min(1, Math.hypot(G.player.vel.x, G.player.vel.z) / 4);
      if (info().glide && G.player.vel.y < -2.2 && !G.player.onGround) G.player.vel.y = -2.2;
      if (G.player.swimming) getOff();
    } else {
      // wander slowly near its spot; tamed ones stay close
      wild.turn -= dt;
      if (wild.turn <= 0) { wild.turn = 2 + Math.random() * 4; wild.dir += (Math.random() - 0.5) * 2; wild.still = Math.random() < 0.5; }
      if (!wild.still && G.active()) {
        const sp = 0.9, nx = mt.x + Math.sin(wild.dir) * sp * dt, nz = mt.z + Math.cos(wild.dir) * sp * dt;
        const g = adv.groundAt(nx, nz, mt.y);
        if (g != null && Math.abs(g - mt.y) <= 1.01) { mt.x = nx; mt.z = nz; mt.y = g; mv = 1; } else wild.dir += 2;
      }
      if (Math.hypot(mt.x - p.x, mt.z - p.z) > 120) { const sp = adv.ringSpot(30, 45); Object.assign(mt, { x: sp.x, y: sp.y, z: sp.z }); }
      wild.m.position.set(mt.x, mt.y, mt.z); wild.m.rotation.y = wild.dir;
    }
    animateMount(wild.m, t, mv);
  }
  function hint() {
    if (riding || !wild || !near(3.5)) return null;
    const M = info();
    if (!tamed()) return `Wild ${M.name} · Use with ${ITEMS[M.food].name} in your bag to feed it (${(S().mount.fed || 0)}/${M.feeds})`;
    return `Your ${M.name} · ${G.has('saddle') ? 'Use to ride' : 'make a Saddle to ride'}`;
  }
  return { update, use, clear, hint, ride: () => info(), get riding() { return riding; }, getOff, get wild() { return wild; }, near };
}
