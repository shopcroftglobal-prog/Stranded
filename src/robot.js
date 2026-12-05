// Buddy, your helper robot. Build it (or win wave 20), upgrade it, and give it a job:
// - Follow me: lights the dark and zaps creatures that come close
// - Dig: flies to ore near you, digs it and carries it in its own pack
// - Guard: stays at your home (or the ship) and zaps creatures and raiders
// Left on Dig, Buddy keeps digging while the game is closed.
import { aliasable } from './planets.js';
import * as THREE from 'three';
import { B, BLOCKS, ITEMS } from './blocks.js';
import { makeBuddy, animate } from './characters.js';
import { profile, saveProfile } from './profile.js';

export const ROBOT_BUILD = { need: { sheet: 6, crystal: 3, gem: 1 }, coins: 100 };
export const ROBOT_LEVELS = [
  null,
  { name: 'Buddy', note: 'Digs slowly, carries 12 things, small zap.' },
  { name: 'Buddy+', need: { sheet: 6, iron: 6 }, coins: 150, note: 'Digs faster, carries 20, stronger zap.' },
  { name: 'Super Buddy', need: { sheet: 8, crystal: 6 }, coins: 300, note: 'Digs much faster, carries 28, zaps further.' },
  { name: 'Mega Buddy', need: { gold: 4, gem: 2 }, coins: 600, note: 'Digs even deeper ore, carries 36, big zap.' },
  { name: 'Star Buddy', need: { gem: 4, scale: 1 }, coins: 1200, note: 'The best: fastest digging, carries 44, huge zap, glows gold.' },
];
export const JOBS = {
  follow: { name: 'Follow me', note: 'Stays by your side, lights the dark and zaps creatures that get close.' },
  dig: { name: 'Dig', note: 'Digs ore near you and keeps it in its pack. Keeps digging while the game is closed.' },
  guard: { name: 'Guard home', note: 'Stays at your Home flag (or the ship) and zaps every creature and raider that comes near.' },
};
const ORE = () => [B.GOLD, B.GLASS, B.SALT, B.CRYSTAL, B.IRON, B.ICE].filter(x => x != null);
const ORE_VALUE = () => ({ [B.GOLD]: 6, [B.GLASS]: 5, [B.SALT]: 5, [B.CRYSTAL]: 4, [B.IRON]: 3, [B.ICE]: 1 });
// what Buddy digs while you are away, per world
const AWAY = { mars: ['iron', 'iron', 'ice', 'crystal', 'rock'], moon: ['iron', 'glass', 'rock', 'crystal'], europa: ['ice', 'ice', 'salt', 'crystal'], proxima: ['iron', 'gold', 'crystal', 'rock'], trappist1e: ['ice', 'iron', 'crystal'], lhs1140b: ['iron', 'gold', 'ice', 'crystal'] };
aliasable(AWAY);
const AWAY_MIN = 5;           // minutes per find while away

export const robotInfo = () => profile.robot || (profile.robot = { lv: 1, job: 'follow', pack: {}, seen: 0, world: null });
export const packCap = () => 4 + 8 * robotInfo().lv;
export const packCount = () => Object.values(robotInfo().pack).reduce((a, b) => a + b, 0);
export const hasRobot = () => !!profile.buddy;

export function createRobot(G, adv) {
  const { scene, sfx } = G;
  let m = null, look = null, t = 0, zapCD = 0, digT = 0, target = null, searchT = 0, awayChecked = false, fullTold = false;
  const light = new THREE.PointLight(0x7dffb0, 0, 14, 1.4); scene.add(light);
  const beamGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const beam = new THREE.Line(beamGeo, new THREE.LineBasicMaterial({ color: 0x7dffb0, transparent: true, opacity: 0.9, fog: false }));
  beam.visible = false; beam.frustumCulled = false; scene.add(beam);
  let beamT = 0;
  const pos = new THREE.Vector3();
  const R = robotInfo;
  const P = () => G.player.pos;
  const W = () => G.look.planet.id;

  function skin() { const lv = R().lv; return lv >= 5 ? 'copper' : lv >= 3 ? 'mint' : 'silver'; }
  function ensure() {
    if (m && look === skin()) return;
    if (m) scene.remove(m);
    look = skin(); m = makeBuddy(look); scene.add(m);
    if (!pos.lengthSq()) pos.set(P().x, P().y + 2, P().z);
    m.position.copy(pos);
    m.scale.setScalar(1 + (R().lv - 1) * 0.08);
  }
  function hide() { if (m) { scene.remove(m); m = null; } light.intensity = 0; beam.visible = false; }

  function zapLine(to, col) {
    const a = beamGeo.attributes.position;
    a.setXYZ(0, pos.x, pos.y + 0.2, pos.z); a.setXYZ(1, to.x, to.y, to.z); a.needsUpdate = true;
    beam.material.color.set(col); beam.visible = true; beamT = 0.18;
  }
  const zapDmg = () => 2 + 3 * R().lv;
  const zapRange = () => 7 + R().lv;
  function zapNear(center, range, every) {
    if (zapCD > 0) return false;
    let best = null, bd = range;
    for (const e of adv.enemies) {
      if (e.hidden > 0 || e.boss) continue;
      const d = e.pos.distanceTo(center);
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) return false;
    zapCD = every;
    zapLine(best.pos.clone().setY(best.pos.y + best.m.userData.height * 0.5), 0x7dffb0);
    sfx.shoot();
    adv.strike(best, zapDmg(), pos);
    return true;
  }

  // ---- digging
  function homeSafe(x, z) { return G.home().inside(x, z) || Math.hypot(x - G.shipCenter.x, z - G.shipCenter.z) < 9; }
  function findOre() {
    const w = G.world, p = P(), r = 7, val = ORE_VALUE(), ore = new Set(ORE());
    let best = null, bs = -1;
    const X0 = Math.floor(p.x), Y0 = Math.floor(p.y), Z0 = Math.floor(p.z);
    for (let x = -r; x <= r; x++) for (let y = -6; y <= 4; y++) for (let z = -r; z <= r; z++) {
      const id = w.get(X0 + x, Y0 + y, Z0 + z);
      if (!ore.has(id)) continue;
      if (homeSafe(X0 + x, Z0 + z)) continue;
      const s = val[id] * 10 - Math.hypot(x, y, z);
      if (s > bs) { bs = s; best = { x: X0 + x, y: Y0 + y, z: Z0 + z, id }; }
    }
    return best;
  }
  function addPack(item, n = 1) {
    const pk = R().pack;
    const room = packCap() - packCount();
    const k = Math.min(room, n);
    if (k > 0) pk[item] = (pk[item] || 0) + k;
    return k;
  }
  function takeAll() {
    const pk = R().pack, got = [];
    for (const k in pk) { if (pk[k] > 0) { G.give(k, pk[k], true); got.push(`${pk[k]} ${ITEMS[k].name}`); } }
    R().pack = {}; fullTold = false; saveProfile(); G.writeSave();
    return got;
  }

  // ---- while you were away
  function checkAway() {
    awayChecked = true;
    const r = R();
    if (r.job !== 'dig' || !r.seen || r.world !== W()) return null;
    const mins = (Date.now() - r.seen) / 60000;
    const n = Math.min(packCap() - packCount(), Math.floor(mins / AWAY_MIN * (1 + (r.lv - 1) * 0.25)));
    if (n <= 0) return null;
    const pool = AWAY[W()] || ['iron', 'rock', 'crystal'];
    const got = {};
    for (let i = 0; i < n; i++) { const k = pool[Math.floor(Math.random() * pool.length)]; got[k] = (got[k] || 0) + 1; }
    for (const k in got) addPack(k, got[k]);
    saveProfile();
    const words = Object.entries(got).map(([k, v]) => `${v} ${ITEMS[k].name}`).join(', ');
    G.banner('Buddy kept digging!', `While you were away Buddy dug ${words}. Take it from Buddy's page in your book (B).`);
    return got;
  }

  function update(dt) {
    t += dt;
    zapCD = Math.max(0, zapCD - dt);
    if (beamT > 0) { beamT -= dt; if (beamT <= 0) beam.visible = false; }
    if (!hasRobot() || !G.look) { hide(); return; }
    ensure();
    const r = R();
    if (!awayChecked && G.active()) checkAway();
    if (G.active()) { r.seen = Date.now(); r.world = W(); }
    let want;
    const yaw = G.player.yaw;
    const beside = new THREE.Vector3(P().x + Math.cos(yaw) * 1.2 + Math.sin(yaw) * 0.6, P().y + 1.6, P().z - Math.sin(yaw) * 1.2 + Math.cos(yaw) * 0.6);
    if (r.job === 'guard') {
      const f = G.state.flag;
      const hx = f ? f.x + 0.5 : G.shipCenter.x, hz = f ? f.z + 0.5 : G.shipCenter.z - 6;
      const hy = (f ? f.y : adv.surface(hx, hz)) + 2.6;
      want = new THREE.Vector3(hx + Math.cos(t * 0.6) * 2.5, hy + Math.sin(t * 2) * 0.2, hz + Math.sin(t * 0.6) * 2.5);
      if (G.active()) zapNear(want, zapRange() + 4, Math.max(0.5, 1.4 - r.lv * 0.15));
    } else if (r.job === 'dig' && G.active()) {
      searchT -= dt;
      if (packCount() >= packCap()) {
        target = null; want = beside;
        if (!fullTold) { fullTold = true; G.toast("Buddy's pack is full. Take what it dug from Buddy's page in your book (B)."); }
      } else {
        if ((!target || G.world.get(target.x, target.y, target.z) !== target.id) && searchT <= 0) { searchT = 1.5; target = findOre(); digT = 0; }
        if (target && Math.hypot(target.x - P().x, target.z - P().z) > 14) target = null;
        if (target) {
          want = new THREE.Vector3(target.x + 0.5, target.y + 1.7, target.z + 0.5);
          if (pos.distanceTo(want) < 1.2) {
            digT += dt;
            const need = Math.max(1.2, 4.5 - r.lv * 0.7);
            if (Math.random() < 0.3) zapLine(new THREE.Vector3(target.x + 0.5, target.y + 0.5, target.z + 0.5), 0xffd060);
            if (Math.random() < 0.15) adv.burst(target.x + 0.5, target.y + 0.8, target.z + 0.5, 0xffe0a0);
            if (digT >= need) {
              const item = BLOCKS[target.id].item;
              G.world.set(target.x, target.y, target.z, B.AIR);
              adv.burst(target.x + 0.5, target.y + 0.5, target.z + 0.5, 0xffd060, 2);
              sfx.pop();
              if (item) addPack(item, 1);
              G.track('robot');
              target = null; digT = 0; saveProfile();
            }
          }
        } else want = beside;
      }
      if (r.lv >= 2) zapNear(pos, 5, 2.2);
    } else {
      want = beside;
      if (G.active()) zapNear(P(), Math.min(6, 3 + r.lv), Math.max(0.8, 2.4 - r.lv * 0.3));
    }
    pos.lerp(want, Math.min(1, dt * (r.job === 'dig' && target ? 3.5 : 2.5)));
    m.position.copy(pos);
    m.position.y += Math.sin(t * 3) * 0.05;
    m.rotation.y = r.job === 'follow' ? yaw : Math.atan2(want.x - pos.x, want.z - pos.z) || m.rotation.y;
    animate(m, t, 0);
    light.position.copy(pos);
    light.color.set(r.lv >= 5 ? 0xffd070 : 0x7dffb0);
    light.intensity += ((adv.isDark() ? 6 : 0) - light.intensity) * Math.min(1, dt * 3);
  }

  function build() {
    if (hasRobot()) return false;
    for (const [k, n] of Object.entries(ROBOT_BUILD.need)) if (G.has(k) < n) return false;
    if (profile.coins < ROBOT_BUILD.coins) return false;
    for (const [k, n] of Object.entries(ROBOT_BUILD.need)) G.take(k, n);
    profile.coins -= ROBOT_BUILD.coins; profile.buddy = true; R().lv = 1; saveProfile(); G.writeSave();
    sfx.voice('robot'); sfx.win(); G.banner('Buddy is alive!', 'Your helper robot is ready. Give it a job on its page.');
    return true;
  }
  function upgrade() {
    const r = R(), nx = ROBOT_LEVELS[r.lv + 1];
    if (!nx || !hasRobot()) return false;
    for (const [k, n] of Object.entries(nx.need)) if (G.has(k) < n) return false;
    if (profile.coins < nx.coins) return false;
    for (const [k, n] of Object.entries(nx.need)) G.take(k, n);
    profile.coins -= nx.coins; r.lv++; saveProfile(); G.writeSave();
    sfx.win(); G.banner(`Buddy is now ${nx.name}!`, nx.note);
    return true;
  }
  function setJob(j) { R().job = j; target = null; saveProfile(); G.toast(`Buddy: ${JOBS[j].name}.`); }
  function reset() { target = null; awayChecked = false; if (m) pos.set(P().x, P().y + 2, P().z); }

  return { update, build, upgrade, setJob, takeAll, reset, checkAway, get pos() { return pos; }, get target() { return target; }, addPack };
}
