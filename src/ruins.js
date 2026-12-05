// Old ruins under the ground. Every world has them (the first one is a short walk west of the
// ship). Go down the stairs, jump the spike pit, dodge the dart walls, then press the three
// switches in the order the old carvings show to open the gate to the treasure room.
import * as THREE from 'three';
import { B, ITEMS } from './blocks.js';
import { hash3 } from './noise.js';
import { profile, saveProfile } from './profile.js';

const CELL = 224, STEPS = 14;
const cache = new Map();
const SYM = ['sun', 'moon', 'star'];
const SW = () => ({ sun: B.SW_SUN, moon: B.SW_MOON, star: B.SW_STAR });
const MARK = () => ({ sun: B.MARK_SUN, moon: B.MARK_MOON, star: B.MARK_STAR });
const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

function wid(world) { return [...(world.p && world.p.planet ? world.p.planet.id : 'x')].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 997; }
export function ruinAt(world, gx, gz) {
  const k = `${wid(world)}:${gx},${gz}`;
  if (cache.has(k)) return cache.get(k);
  let r = null, x = null, z = null;
  if (gx === -1 && gz === 0) { x = -110; z = 40; }          // the first one, west of the ship
  else if (hash3(gx, 21, gz, 51 + wid(world)) > 0.5) {
    x = gx * CELL + 20 + Math.floor(hash3(gx, 22, gz, 52) * (CELL - 80));
    z = gz * CELL + 20 + Math.floor(hash3(gx, 23, gz, 53) * (CELL - 60));
    if (Math.hypot(x, z) < 120 || Math.hypot(x - 62, z + 64) < 70) x = null;
  }
  if (x != null) {
    const s = world.column(x, z).h;
    const y0 = s - STEPS;
    if (y0 >= 4) {
      const seed = Math.floor(hash3(gx + wid(world), 24, gz, 54) * 1e6);
      r = { x, z, s, y0, seed, key: `${x},${z}`, order: PERMS[seed % 6].map(i => SYM[i]), place: PERMS[(seed >> 3) % 6].map(i => SYM[i]) };
      r.map = blueprint(r);
    }
  }
  cache.set(k, r);
  return r;
}
export function ruinsNear(world, x, z) {
  const out = [], gx = Math.floor(x / CELL), gz = Math.floor(z / CELL);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const r = ruinAt(world, gx + a, gz + b); if (r) out.push(r); }
  return out;
}
// where everything is, relative to the ruin's corner
function layout(r) {
  const rx = r.x, rz = r.z, y0 = r.y0;
  const cx1 = rx + 1 + STEPS, cx2 = cx1 + 15, px1 = cx2 + 1, px2 = px1 + 8;
  return { rx, rz, y0, cx1, cx2, px1, px2 };
}
function blueprint(r) {
  const m = new Map(), L = layout(r), { rx, rz, y0, cx1, cx2, px1, px2 } = L;
  const set = (x, y, z, id) => m.set(`${x},${y},${z}`, id);
  const rooms = [];
  // stairs down
  for (let i = 0; i < STEPS; i++) rooms.push({ x1: rx + 1 + i, x2: rx + 1 + i, y1: r.s - i + 1, y2: r.s - i + 4, z1: rz - 1, z2: rz + 1, open: i === 0 ? 'w' : null });
  rooms.push({ x1: cx1, x2: cx2, y1: y0 + 1, y2: y0 + 4, z1: rz - 1, z2: rz + 1 });            // corridor
  rooms.push({ x1: cx1 + 4, x2: cx1 + 5, y1: y0 - 2, y2: y0, z1: rz - 1, z2: rz + 1 });        // the spike pit
  rooms.push({ x1: px1, x2: px2, y1: y0 + 1, y2: y0 + 5, z1: rz - 4, z2: rz + 4 });             // puzzle room
  rooms.push({ x1: px1 + 2, x2: px1 + 6, y1: y0 + 1, y2: y0 + 4, z1: rz + 6, z2: rz + 10 });    // treasure room
  for (const q of rooms) for (let x = q.x1 - 1; x <= q.x2 + 1; x++) for (let y = q.y1 - 1; y <= q.y2 + 1; y++) for (let z = q.z1 - 1; z <= q.z2 + 1; z++) {
    if (q.open === 'w' && x === q.x1 - 1) continue;
    if (y > r.s + 6) continue;
    if (!m.has(`${x},${y},${z}`)) set(x, y, z, B.OLDBRICK);
  }
  for (const q of rooms) for (let x = q.x1; x <= q.x2; x++) for (let y = q.y1; y <= q.y2; y++) for (let z = q.z1; z <= q.z2; z++) set(x, y, z, B.AIR);
  // the doorway at the top: an arch and a lamp
  for (let y = r.s + 1; y <= r.s + 5; y++) { set(rx, y, rz - 2, B.OLDBRICK); set(rx, y, rz + 2, B.OLDBRICK); }
  for (let z = rz - 2; z <= rz + 2; z++) set(rx, r.s + 5, z, B.OLDBRICK);
  set(rx, r.s + 6, rz, B.OLDLAMP);
  for (let z = rz - 1; z <= rz + 1; z++) for (let y = r.s + 1; y <= r.s + 4; y++) for (let x = rx - 3; x <= rx; x++) set(x, y, z, B.AIR);
  // stairs: each step is a brick
  for (let i = 0; i < STEPS; i++) for (let z = rz - 1; z <= rz + 1; z++) set(rx + 1 + i, r.s - i, z, B.OLDBRICK);
  // traps
  for (let x = cx1 + 4; x <= cx1 + 5; x++) for (let z = rz - 1; z <= rz + 1; z++) set(x, y0 - 3, z, B.OLDSPIKE);
  for (const x of [cx1 + 9, cx1 + 12]) set(x, y0 + 2, rz - 2, B.DART);
  for (let x = cx1; x <= cx2; x += 4) set(x, y0 + 3, rz + 2, B.OLDLAMP);
  // the puzzle: switches on the back wall, the carvings above show the right order
  r.place.forEach((s, k) => set(px2 + 1, y0 + 2, rz - 3 + k * 3, SW()[s]));
  r.order.forEach((s, k) => set(px2 + 1, y0 + 4, rz - 3 + k * 3, MARK()[s]));
  set(px1, y0 + 4, rz - 5, B.OLDLAMP); set(px2, y0 + 4, rz - 5, B.OLDLAMP);
  // the gate to the treasure
  for (let x = px1 + 3; x <= px1 + 5; x++) for (let y = y0 + 1; y <= y0 + 3; y++) set(x, y, rz + 5, B.OLDGATE);
  set(px1 + 3, y0 + 1, rz + 10, B.OLDCHEST); set(px1 + 5, y0 + 1, rz + 10, B.OLDCHEST);
  set(px1 + 4, y0 + 4, rz + 11, B.OLDLAMP);
  r.L = L;
  r.min = [rx - 1, rz - 6]; r.max = [px2 + 2, rz + 12];
  return m;
}
export function decorate(world, cx, cz, put) {
  const x0 = cx * 16, z0 = cz * 16;
  for (const r of ruinsNear(world, x0 + 8, z0 + 8)) {
    if (x0 + 16 < r.min[0] || x0 > r.max[0] || z0 + 16 < r.min[1] || z0 > r.max[1]) continue;
    for (const [k, id] of r.map) { const [x, y, z] = k.split(',').map(Number); if (x >= x0 && x < x0 + 16 && z >= z0 && z < z0 + 16) put(x, y, z, id); }
  }
}

export function createRuins(G, adv) {
  const { sfx } = G;
  let dartT = 0, spikeT = 0;
  const S = () => G.state;
  const P = () => G.player.pos;
  const nearest = () => { let best = null, bd = 1e9; for (const r of ruinsNear(G.world, P().x, P().z)) { const d = Math.hypot(r.x - P().x, r.z - P().z); if (d < bd) { bd = d; best = r; } } return best && { r: best, d: bd }; };
  const solved = (r) => !!(S().ruins && S().ruins[r.key] && S().ruins[r.key].open);
  function update(dt) {
    if (!G.active()) return;
    const n = nearest();
    if (!n) return;
    const r = n.r, L = r.L, p = P();
    if (n.d < 22 && !(S().ruins && S().ruins[r.key])) { S().ruins = S().ruins || {}; S().ruins[r.key] = { open: false, press: [] }; G.note('ruins'); G.banner('Old ruins!', 'Someone built this long ago. Go down the stairs. Watch out for traps, and look for treasure.'); }
    // spikes hurt
    spikeT -= dt;
    if (spikeT <= 0 && G.world.get(Math.floor(p.x), Math.floor(p.y - 0.1), Math.floor(p.z)) === B.OLDSPIKE) { spikeT = 0.7; adv.hurtMe(2, 'trap'); G.shake(0.15); }
    // dart walls shoot across the corridor when you walk past
    dartT -= dt;
    const inHall = p.x > L.cx1 && p.x < L.cx2 + 1 && Math.abs(p.z - L.rz - 0.5) < 2 && p.y > L.y0 - 4 && p.y < L.y0 + 5;
    if (inHall && dartT <= 0) {
      for (const x of [L.cx1 + 9, L.cx1 + 12]) if (Math.abs(p.x - x - 0.5) < 2.2 && G.world.get(x, L.y0 + 2, L.rz - 2) === B.DART) {
        dartT = 1.1;
        adv.shots.push({ p: new THREE.Vector3(x + 0.5, L.y0 + 2.5, L.rz - 1.4), v: new THREE.Vector3(0, 0, 14), dmg: 2, life: 1, mesh: adv.shotMesh(0x6a4a2a) });
        sfx.shoot();
      }
    }
  }
  function useBlock(hit) {
    const id = hit.id;
    if (id === B.SW_SUN || id === B.SW_MOON || id === B.SW_STAR) {
      const n = nearest(); if (!n) return true;
      const r = n.r, st = (S().ruins = S().ruins || {})[r.key] || (S().ruins[r.key] = { open: false, press: [] });
      if (st.open) { G.toast('The gate is already open.'); return true; }
      const sym = id === B.SW_SUN ? 'sun' : id === B.SW_MOON ? 'moon' : 'star';
      if (st.press.includes(sym)) { G.toast('That switch is already pressed.'); return true; }
      st.press.push(sym); sfx.place();
      adv.burst(hit.x + 0.5, hit.y + 0.5, hit.z - 0.2, sym === 'sun' ? 0xffb040 : sym === 'moon' ? 0x80b0ff : 0xc070ff, 2);
      const ok = st.press.every((s, k) => s === r.order[k]);
      if (!ok) { st.press = []; sfx.deny(); G.shake(0.2); G.toast('Clunk! Wrong order. The switches reset. Look at the old carvings above them.'); return true; }
      if (st.press.length === 3) {
        st.open = true;
        const L = r.L;
        for (let x = L.px1 + 3; x <= L.px1 + 5; x++) for (let y = L.y0 + 1; y <= L.y0 + 3; y++) G.world.set(x, y, L.rz + 5, B.AIR);
        sfx.win(); G.shake(0.4); G.banner('The gate opens!', 'The treasure room is open.'); G.track('ruin');
      } else G.toast(`Click! ${3 - st.press.length} to go.`);
      G.writeSave();
      return true;
    }
    if (id === B.OLDCHEST) {
      G.world.set(hit.x, hit.y, hit.z, B.OLDCHEST_OPEN);
      const pw = adv.power(), coins = Math.round((80 + Math.random() * 80) * pw);
      profile.coins += coins; saveProfile();
      const got = { gold: 2 + Math.floor(Math.random() * 3), gem: 1 + (Math.random() < 0.4 ? 1 : 0) };
      if (Math.random() < 0.4) got.crate = 1;
      if (Math.random() < 0.5) got.oldkey = 1;
      for (const [k, v] of Object.entries(got)) G.give(k, v, true);
      sfx.win(); adv.burst(hit.x + 0.5, hit.y + 1, hit.z + 0.5, 0xffd060, 4);
      G.banner('Treasure!', `+${coins} coins, ${Object.entries(got).map(([k, v]) => `${v} ${ITEMS[k].name}`).join(', ')}.`);
      G.note('ruinchest'); G.writeSave();
      return true;
    }
    return false;
  }
  function status() {
    const n = nearest();
    if (!n || n.d > 260 || n.d < 8 || solved(n.r) || (n.d < 60 && P().y < n.r.s - 3)) return '';
    const dx = n.r.x - P().x, dz = n.r.z - P().z;
    const dir = (Math.abs(dz) > Math.abs(dx) * 0.5 ? (dz < 0 ? 'north' : 'south') : '') + (Math.abs(dx) > Math.abs(dz) * 0.5 ? (dz && Math.abs(dz) > Math.abs(dx) * 0.5 ? '-' : '') + (dx < 0 ? 'west' : 'east') : '');
    return `Old ruins: ${Math.round(n.d)} m ${dir}`;
  }
  return { update, useBlock, status, nearest };
}
