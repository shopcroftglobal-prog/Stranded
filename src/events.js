// Sky events: every few minutes something happens near you.
// - Gold meteor rain: glowing rocks fall and leave Gold, Purple crystal or a Gem where they land
// - Solar storm: the sky glows, air runs out twice as fast outside, but every block you dig counts double
// - Cargo pod: a supply pod crashes nearby. Reach it before it burns up for the loot inside
// - Find swarm: lots of friendly finds come out at once
import * as THREE from 'three';
import { B, ITEMS } from './blocks.js';
import { profile, saveProfile } from './profile.js';

export const EVENT_NAMES = { meteors: 'Gold meteor rain', solar: 'Solar storm', pod: 'Cargo pod', swarm: 'Find swarm' };

export function createEvents(G, adv) {
  const { scene, sfx } = G;
  let ev = null, nextT = 200 + Math.random() * 120, joined = false;
  const rocks = [];
  let tint = null;
  const P = () => G.player.pos;
  const rnd = Math.random;

  function overlay() {
    if (tint) return tint;
    tint = document.createElement('div'); tint.id = 'solarTint';
    tint.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity 2s;background:radial-gradient(ellipse at 50% 0%, rgba(120,255,180,0.28), rgba(160,90,255,0.12) 55%, transparent 80%);mix-blend-mode:screen;z-index:1';
    document.body.appendChild(tint); return tint;
  }
  function start(kind) {
    if (ev) return false;
    kind = kind || ['meteors', 'solar', 'pod', 'swarm'][Math.floor(rnd() * 4)];
    joined = false;
    if (kind === 'meteors') { ev = { kind, t: 30, dropT: 0, left: 12 }; sfx.roar(); G.banner('Gold meteor rain!', 'Glowing rocks are falling. Where they land you find Gold, crystals and Gems. Don\'t stand under them!'); }
    if (kind === 'solar') { ev = { kind, t: 60 }; overlay().style.opacity = '1'; sfx.wave(); G.banner('Solar storm!', 'For one minute every block you dig counts double. Your air runs out twice as fast outside.'); }
    if (kind === 'pod') {
      const a = rnd() * Math.PI * 2, r = 40 + rnd() * 20, x = P().x + Math.cos(a) * r, z = P().z + Math.sin(a) * r;
      const y = adv.surface(x, z);
      const m = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.8), new THREE.MeshLambertMaterial({ color: 0xc8ccd2 })); body.position.y = 0.6; body.rotation.set(0.3, 0, 0.25); body.castShadow = true; m.add(body);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.3, 1.84), new THREE.MeshLambertMaterial({ color: 0x3a8ad0, emissive: 0x1a4a8a })); stripe.position.y = 0.6; stripe.rotation.copy(body.rotation); m.add(stripe);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.4, 40, 0.4), new THREE.MeshBasicMaterial({ color: 0x6ad0ff, transparent: true, opacity: 0.35, depthWrite: false })); beam.position.y = 20; m.add(beam);
      m.position.set(x, y + 60, z); scene.add(m);
      ev = { kind, t: 90, m, x, y, z, fall: 2 };
      sfx.boom(); G.banner('A cargo pod is falling!', 'Get to the blue light in 90 seconds, before it burns up.');
    }
    if (kind === 'swarm') { ev = { kind, t: 40 }; for (let k = 0; k < 5; k++) adv.spawnFind(); G.banner('Find swarm!', 'Lots of friendly finds are out. Catch them while you can!'); sfx.wave(); }
    G.note('event-' + kind);
    return true;
  }
  function join() { if (joined) return; joined = true; G.track('event'); }
  function end() {
    if (!ev) return;
    if (ev.kind === 'solar') { overlay().style.opacity = '0'; if (joined) G.toast('The solar storm is over.'); }
    if (ev.kind === 'pod' && ev.m) { scene.remove(ev.m); G.toast('The cargo pod burned up.'); }
    if (ev.kind === 'swarm') join();
    ev = null;
  }
  function update(dt) {
    // falling rocks
    for (let i = rocks.length - 1; i >= 0; i--) {
      const r = rocks[i];
      r.p.addScaledVector(r.v, dt);
      r.m.position.copy(r.p); r.m.rotation.x += dt * 5;
      G.flames.emit(r.p.x, r.p.y, r.p.z, 0, 2, 0, 0.6);
      const X = Math.floor(r.p.x), Y = Math.floor(r.p.y), Z = Math.floor(r.p.z);
      if (G.world.solid(X, Y, Z) || r.p.y < 1) {
        scene.remove(r.m); rocks.splice(i, 1); sfx.boom(); G.shake(0.12);
        for (let k = 0; k < 14; k++) G.flames.emit(r.p.x, r.p.y + 0.5, r.p.z, (rnd() - 0.5) * 5, rnd() * 5, (rnd() - 0.5) * 5, 0.6);
        const safe = G.home().inside(X, Z) || Math.hypot(X - G.shipCenter.x, Z - G.shipCenter.z) < 10;
        if (!safe) { const y = G.world.surfaceY(X, Z); const ore = rnd() < 0.5 ? B.GOLD : B.CRYSTAL; G.world.set(X, y, Z, ore); r.land = [X, y, Z]; }
        if (!G.calm() && r.p.distanceTo(new THREE.Vector3(P().x, P().y + 1, P().z)) < 2.2) adv.hurtMe(2, 'meteor');
        if (Math.hypot(P().x - r.p.x, P().z - r.p.z) < 30) join();
        if (rnd() < 0.25) { G.give('gem', 1, true); G.toast('A meteor dropped a Gem near you!'); }
      }
    }
    if (!G.active()) return;
    if (!ev) {
      if (!G.state.won || adv.wave || G.calm()) return;
      nextT -= dt;
      if (nextT <= 0) { nextT = 360 + rnd() * 200; start(); }
      return;
    }
    ev.t -= dt;
    if (ev.kind === 'meteors') {
      ev.dropT -= dt;
      if (ev.dropT <= 0 && ev.left > 0) {
        ev.dropT = 2 + rnd() * 1.5; ev.left--;
        const a = rnd() * Math.PI * 2, r = 6 + rnd() * 22;
        const tx = P().x + Math.cos(a) * r, tz = P().z + Math.sin(a) * r;
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshLambertMaterial({ color: 0xffc23a, emissive: 0xff8a1a, emissiveIntensity: 1.5 }));
        scene.add(m);
        if (rocks.length < 2) sfx.whistle();
        rocks.push({ m, p: new THREE.Vector3(tx - 20, P().y + 50, tz - 8), v: new THREE.Vector3(20, -50, 8).normalize().multiplyScalar(34) });
      }
    }
    if (ev.kind === 'solar' && G.player && !G.covered()) join();
    if (ev.kind === 'pod') {
      if (ev.fall > 0) { ev.fall -= dt; ev.m.position.y = ev.y + Math.max(0, ev.fall / 2) * 60; G.flames.emit(ev.x, ev.m.position.y + 1, ev.z, 0, 4, 0, 0.8); if (ev.fall <= 0) { sfx.boom(); G.shake(0.3); } }
      ev.m.rotation.y += dt * 0.5;
      if (ev.fall <= 0 && Math.hypot(P().x - ev.x, P().z - ev.z) < 2.2 && Math.abs(P().y - ev.y) < 4) {
        const coins = Math.round((70 + rnd() * 60) * adv.power());
        profile.coins += coins; saveProfile();
        const got = adv.chest(Math.max(10, 20));
        if (rnd() < 0.4) got.crate = 1;
        got.fuelcell = (got.fuelcell || 0) + 1;
        for (const [k, n] of Object.entries(got)) G.give(k, n, true);
        sfx.win(); G.banner('You got the cargo pod!', `+${coins} coins, ${Object.entries(got).map(([k, n]) => `${n} ${ITEMS[k].name}`).join(', ')}.`);
        join(); scene.remove(ev.m); ev.m = null; ev = null; G.writeSave();
        return;
      }
    }
    if (ev.t <= 0) end();
  }
  const status = () => {
    if (!ev) return '';
    if (ev.kind === 'pod') return `Cargo pod: ${Math.round(Math.hypot(P().x - ev.x, P().z - ev.z))} m · ${Math.ceil(ev.t)} s left`;
    return `${EVENT_NAMES[ev.kind]}: ${Math.ceil(ev.t)} s`;
  };
  const reset = () => { if (ev && ev.m) scene.remove(ev.m); if (tint) tint.style.opacity = '0'; ev = null; for (const r of rocks) scene.remove(r.m); rocks.length = 0; };
  return { update, start, end, status, reset, get ev() { return ev; }, double: () => !!ev && ev.kind === 'solar', airMul: () => (ev && ev.kind === 'solar' ? 2 : 1) };
}
