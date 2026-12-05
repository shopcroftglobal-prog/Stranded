// Night raiders: small gangs that sneak in at night (or in a storm on worlds with no night)
// and try to steal from your Storage boxes. A Box lock keeps them out. Spike traps, walls
// and Buddy on guard help. Catch a raider before it gets away and you get your things back.
import * as THREE from 'three';
import { B, ITEMS } from './blocks.js';
import { profile, saveProfile } from './profile.js';

export function createRaiders(G, adv) {
  const { sfx } = G;
  let raidT = 90, active = [], warned = false;
  const S = () => G.state;
  const locks = () => S().locks || (S().locks = {});
  const isLocked = (k) => !!locks()[k];
  const keyPos = (k) => { const [x, y, z] = k.split(',').map(Number); return { x, y, z }; };

  function targetBox() {
    const p = G.player.pos;
    let best = null, bd = 80;
    for (const k in S().boxes) {
      const bx = S().boxes[k];
      if (!Object.values(bx).some(n => n > 0)) continue;
      const q = keyPos(k);
      if (G.world.get(q.x, q.y, q.z) !== B.BOX) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }
  function sack(m) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 0.3), new THREE.MeshLambertMaterial({ color: 0x7a5a34 }));
    s.position.set(0, 0.55, -0.25); m.add(s);
  }
  function raid(force) {
    const k = targetBox();
    if (!k) return false;
    const q = keyPos(k), n = 2 + Math.floor(Math.random() * 2) + (Math.random() < 0.3 ? 1 : 0);
    const a0 = Math.random() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i - n / 2) * 0.25, r = 24 + Math.random() * 4;
      const x = q.x + 0.5 + Math.cos(a) * r, z = q.z + 0.5 + Math.sin(a) * r;
      const e = adv.spawnEnemy('imp', { visitor: true, spot: { x, z, y: adv.surface(x, z) }, n: 5 });
      e.name = 'Night raider'; e.speed *= 1.1; sack(e.m);
      e.raider = { box: k, loot: null, from: { x: q.x + 0.5, z: q.z + 0.5 }, away: { x: q.x + 0.5 + Math.cos(a) * 45, z: q.z + 0.5 + Math.sin(a) * 45 } };
      e.goal = goal;
      active.push(e);
    }
    sfx.roar();
    G.banner('Night raiders!', isLocked(k) ? 'Raiders are sneaking up on your Storage box. It is locked, but chase them off!' : 'Raiders are going for your Storage box! Stop them, or use a Box lock next time.');
    G.note('raider');
    return true;
  }
  function goal(e) {
    const r = e.raider, me = G.player.pos;
    // if you get close, they fight back
    if (Math.hypot(me.x - e.pos.x, me.z - e.pos.z) < 3.5) return me;
    if (r.loot || r.flee) return { x: r.away.x, y: e.pos.y, z: r.away.z };
    const q = keyPos(r.box); return { x: q.x + 0.5, y: q.y, z: q.z + 0.5 };
  }
  function update(dt) {
    active = active.filter(e => adv.enemies.includes(e));
    for (const e of active) {
      const r = e.raider, q = keyPos(r.box);
      if (!r.loot && !r.flee && Math.hypot(e.pos.x - q.x - 0.5, e.pos.z - q.z - 0.5) < 1.8) {
        const bx = S().boxes[r.box];
        if (isLocked(r.box) || !bx || G.world.get(q.x, q.y, q.z) !== B.BOX) { r.flee = true; G.toast('A raider tried your box, but the lock held!'); continue; }
        const kinds = Object.keys(bx).filter(k => bx[k] > 0).sort(() => Math.random() - 0.5).slice(0, 2);
        r.loot = {};
        for (const k of kinds) { const n = Math.min(bx[k], 1 + Math.floor(Math.random() * 6)); bx[k] -= n; if (bx[k] <= 0) delete bx[k]; r.loot[k] = n; }
        sfx.deny(); G.toast(`A raider stole ${Object.entries(r.loot).map(([k, n]) => `${n} ${ITEMS[k].name}`).join(' and ')}! Catch it!`);
        G.writeSave();
      }
      if ((r.loot || r.flee) && Math.hypot(e.pos.x - r.from.x, e.pos.z - r.from.z) > 36) {
        if (r.loot) G.toast(`A raider got away with ${Object.entries(r.loot).map(([k, n]) => `${n} ${ITEMS[k].name}`).join(' and ')}.`);
        adv.enemies.splice(adv.enemies.indexOf(e), 1); G.scene.remove(e.m);
      }
    }
    if (G.calm() || adv.wave || !S().won) return;
    const night = adv.daylight < 0.35 || (adv.dayLength() === 0 && S().storm && S().storm.on);
    if (!night) { warned = false; return; }
    if (active.length) return;
    raidT -= dt;
    if (raidT <= 0) { raidT = 150 + Math.random() * 120; if (Math.random() < 0.7) raid(); }
  }
  function onKill(e) {
    if (!e.raider) return;
    G.track('raider');
    profile.coins += 10; saveProfile();
    if (e.raider.loot) {
      for (const [k, n] of Object.entries(e.raider.loot)) G.give(k, n, true);
      G.toast(`You caught the raider and got back ${Object.entries(e.raider.loot).map(([k, n]) => `${n} ${ITEMS[k].name}`).join(' and ')}! +10 coins`);
    } else G.toast('Raider chased off! +10 coins');
  }
  // hold a Box lock and Use it on a Storage box
  function useLock(hit) {
    if (!hit || hit.id !== B.BOX) return false;
    const k = `${hit.x},${hit.y},${hit.z}`;
    if (isLocked(k)) { G.toast('This box is already locked.'); return true; }
    G.take('lock', 1); locks()[k] = true; G.writeSave(); sfx.install && sfx.install();
    G.toast('Box locked! Raiders cannot open it. You still can.');
    return true;
  }
  function reset() { active = []; raidT = 90; }
  return { update, raid, onKill, useLock, isLocked, reset, get active() { return active; } };
}
