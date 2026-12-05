// The sound director: every frame it listens to what is going on and plays the world around you.
// World sounds per planet, creatures calling, engines, water, warnings (low air, low health).
import { BLOCKS } from './blocks.js';
import { baseOf } from './planets.js';
import { sfx, at, setListener, setAmbience, updateWorld, setLoop, cartClack, setWorldVolume, setRoarPitch, materialOf } from './audio.js';

const matCache = {};
export function matOf(id) { return matCache[id] || (matCache[id] = materialOf(BLOCKS[id] && BLOCKS[id].name)); }
// each dragon has its own voice: the heavy ones lower, the crystal one higher
const ROAR = { mars: 1, moon: 0.9, europa: 1.12, proxima: 0.85, trappist1e: 1.05, lhs1140b: 0.68, glass: 1.35, tide: 0.95, ring: 0.8 };

// env: getters from the game (see main.js)
export function createSounds(G, adv, env) {
  let t = 0, depthT = 0, depth = 0, swimT = 0, wasSwim = false, airT = 0, heartT = 0, lastAir = 100, hungry = false;
  let creatureT = 1, wingT = 0, gallopT = 0, lastCart = null, kind = null;
  const ground = () => {
    const p = G.player; if (!p) return 'stone';
    const x = Math.floor(p.pos.x), z = Math.floor(p.pos.z);
    const id = G.world.get(x, Math.floor(p.pos.y - 0.05), z) || G.world.get(x, Math.floor(p.pos.y) - 1, z);
    return id ? matOf(id) : 'stone';
  };
  // how many solid blocks are over your head (0 = open sky)
  function roof() {
    const p = G.player, x = Math.floor(p.pos.x), z = Math.floor(p.pos.z);
    let n = 0;
    for (let y = Math.floor(p.pos.y) + 2; y < Math.floor(p.pos.y) + 40 && y < 255; y++) { const id = G.world.get(x, y, z); if (id && BLOCKS[id] && BLOCKS[id].solid !== false) n++; }
    return n;
  }
  function update(dt, s) {
    t += dt;
    const p = G.player;
    if (!p) return;
    // where the ears are
    setListener(p.pos.x, p.pos.y + 1.6, p.pos.z, p.yaw);
    // which world we hear
    const want = s.race ? 'race' : s.station ? 'station' : s.camp ? 'camp' : s.playing || s.title ? baseOf(s.world) : null;
    if (want !== kind) { kind = want; setAmbience(want); setRoarPitch(ROAR[baseOf(s.world)] || 1); }
    if (s.race || !s.playing) { for (const k of ['rover', 'boat', 'cart', 'fly']) setLoop(k, false); updateWorld({ dt, night: s.night }); return; }
    depthT -= dt; if (depthT <= 0) { depthT = 0.3; depth = roof(); }
    const wl = G.waterLevel ? G.waterLevel() : null;
    const wet = wl != null && p.pos.y + 1.6 < wl;
    const seaNear = wl == null ? 0.12 : Math.max(0.15, 1 - Math.max(0, p.pos.y - wl) / 30);
    updateWorld({
      dt, storm: s.storm, rain: s.rain, thunder: s.rain && s.thunder, night: s.night, depth: depth >= 4 ? depth : 0, inside: depth > 0 && depth < 4,
      wet, seaNear, airLow: s.air < 25, outside: !s.safeAir,
    });
    // water: a splash going in and out, strokes while you swim
    if (p.swimming !== wasSwim) { if (p.swimming) sfx.splash(Math.abs(p.vel.y) > 6); else sfx.swim(); wasSwim = p.swimming; }
    const sp = Math.hypot(p.vel.x, p.vel.z);
    if (p.swimming && sp > 0.8) { swimT -= dt; if (swimT <= 0) { swimT = 0.75; sfx.swim(); } }
    // engines
    const ride = s.riding;
    setLoop('rover', !!p.rover, sp / 9);
    setLoop('boat', ride === 'boat', Math.abs(s.rideSpeed || 0) / 7);
    setLoop('cart', ride === 'cart' && s.rideSpeed > 0.3, (s.rideSpeed || 0) / 12);
    if (ride === 'cart') cartClack((s.rideSpeed || 0) * dt);
    const fall = Math.abs(p.vel.y), fast = p.fly ? Math.hypot(sp, fall) : fall;
    setLoop('fly', fast > 9 && !p.swimming, (fast - 9) / 20);
    // riding an animal: soft footfalls that get quicker with speed
    if (s.mounted && p.onGround && sp > 1) { gallopT -= dt * sp; if (gallopT <= 0) { gallopT = 3.2; sfx.step('soft'); sfx.step(ground()); } }
    // warnings: air running low beeps, faster near the end; a heartbeat when hurt badly
    if (s.air < 25 && s.air < lastAir && !s.safeAir) { airT -= dt; if (airT <= 0) { airT = s.air < 10 ? 0.9 : 2; sfx.airLow(); } } else airT = 0;
    if (s.air - lastAir > 15) sfx.airFill();
    lastAir = s.air;
    if (s.hp > 0 && s.hp <= s.maxHp * 0.25) { heartT -= dt; if (heartT <= 0) { heartT = s.hp <= s.maxHp * 0.12 ? 0.7 : 1.1; sfx.heart(); } } else heartT = 0;
    if (s.food != null) { if (s.food < 5 && !hungry) { hungry = true; sfx.hungry(); } if (s.food >= 6) hungry = false; }
    // creatures: now and then one of them calls out, from where it is
    creatureT -= dt;
    if (creatureT <= 0) {
      creatureT = 0.6 + Math.random() * 0.9;
      const near = (list, r) => list.filter(e => e && e.pos && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < r && !e.hidden);
      const foes = near(adv.enemies || [], 24).filter(e => !e.boss);
      if (foes.length && Math.random() < 0.45) { const e = foes[Math.floor(Math.random() * foes.length)]; at(e.pos.x, e.pos.y + 1, e.pos.z, e.type, 26); }
      const finds = near(adv.finds || [], 16);
      if (finds.length && Math.random() < 0.3) { const f = finds[Math.floor(Math.random() * finds.length)]; at(f.pos.x, f.pos.y + 0.5 + (f.float || 0), f.pos.z, f.kind, 18); }
      for (const a of (s.animals || [])) if (Math.random() < 0.05) at(a.x, a.y + 1, a.z, 'animal', 18);
      for (const v of (s.villagers || [])) if (Math.random() < 0.04) at(v.x, v.y + 1, v.z, 'villager', 14);
    }
    // the dragon: big wing beats while it is in the air
    const boss = (adv.enemies || []).find(e => e.boss && !e.hidden);
    if (boss) { wingT -= dt; if (wingT <= 0) { wingT = 0.75; at(boss.pos.x, boss.pos.y + 2, boss.pos.z, 'wings', 50, 1.6); } }
  }
  return { update, ground, volume: (v) => setWorldVolume(v) };
}
