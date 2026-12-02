// How each world is drawn and shaped. Real numbers live in planets.js;
// worldParams() turns them into terrain, ore and light settings.
import { planetById, starColor, starSizeDeg, baseOf } from './planets.js';

// Block colours per world (our own palettes). Keys match textures.js.
const PALS = {
  mars: {},   // the original Mars palette in textures.js
  moon: {
    redTop: ['#9a9894', '#8e8c88', '#a6a4a0', '#84827e', '#b0aeaa'],
    redSide: ['#7c7a76', '#72706c', '#86847f', '#68665f'],
    dust: ['#6e6c68', '#64625e', '#787672', '#5a5854'], dustLine: '#4e4c48',
    stone: ['#3b3a3e', '#333236', '#45444a', '#2c2b30'], stoneFleck: '#5c5b63',
    rock: ['#c2beb6', '#b3afa7', '#cfcbc3', '#a5a199'], rockEdge: '#85817a',
    oreBase: ['#302f34', '#2a292e', '#38373c'],
    deep: ['#121214', '#18181b', '#0e0e10'], deepVein: '#2a2a36',
  },
  europa: {
    redTop: ['#ece7dd', '#e0dacd', '#f4f0e8', '#d6cfc1', '#faf8f2'],
    redSide: ['#d2c9b8', '#c6bdab', '#ddd5c6', '#bbb19e'],
    dust: ['#c9d3da', '#bcc7cf', '#d5dee4', '#b0bcc6'], dustLine: '#a3b0bb',
    stone: ['#4a4f58', '#40454e', '#555a63', '#383c45'], stoneFleck: '#6d7480',
    rock: ['#9a9590', '#8c8782', '#a8a39e', '#7e7974'], rockEdge: '#615d59',
    oreBase: ['#3b3f48', '#353941', '#434751'],
    deep: ['#10141c', '#151a23', '#0c1018'], deepVein: '#1e3a4a',
  },
  proxima: {
    redTop: ['#6a4442', '#5e3c3b', '#77504c', '#523534', '#83594f'],
    redSide: ['#4e3332', '#452d2d', '#583a38', '#3c2727'],
    dust: ['#3f2a2b', '#372526', '#473030', '#2f2021'], dustLine: '#2a1b1c',
    stone: ['#2e2628', '#272022', '#363032', '#211b1d'], stoneFleck: '#4a3e40',
    rock: ['#958a80', '#877c72', '#a2978d', '#7a6f65'], rockEdge: '#5a5048',
    oreBase: ['#2e2427', '#282023', '#36292d'],
    deep: ['#120c0d', '#181112', '#0e0909'], deepVein: '#3a1a10',
  },
  trappist1e: {
    redTop: ['#4f5148', '#474940', '#595b51', '#3f4139', '#64665b'],
    redSide: ['#3e403a', '#373933', '#464841', '#30322d'],
    dust: ['#6e6a5c', '#646052', '#787466', '#5a5649'], dustLine: '#4c493e',
    stone: ['#2f3236', '#292c30', '#373a3f', '#23262a'], stoneFleck: '#50555c',
    rock: ['#8f9089', '#82837c', '#9c9d96', '#75766f'], rockEdge: '#56574f',
    oreBase: ['#2a2d31', '#25282c', '#313438'],
    deep: ['#0e1012', '#131517', '#0a0c0e'], deepVein: '#1a2a2a',
  },
  lhs1140b: {
    redTop: ['#eef3f6', '#e2e9ee', '#f7fafc', '#d8e1e8', '#ffffff'],
    redSide: ['#c3ced6', '#b6c2cb', '#ced8df', '#a9b6c0'],
    dust: ['#aab8c4', '#9eadb9', '#b6c3ce', '#92a1ae'], dustLine: '#8796a3',
    stone: ['#495059', '#40474f', '#535a63', '#383e46'], stoneFleck: '#6a727c',
    rock: ['#9ba0a6', '#8d9298', '#a8adb3', '#80858b'], rockEdge: '#61666c',
    oreBase: ['#3d434b', '#373d44', '#454b53'],
    deep: ['#0f1216', '#14181d', '#0b0e12'], deepVein: '#22303e',
  },
  glass: {
    redTop: ['#5a6ab0', '#5060a4', '#6676bc', '#48589a', '#7484c8'],
    redSide: ['#3e4a86', '#36427a', '#465294', '#2e3a6e'],
    dust: ['#343c6a', '#2e3560', '#3a4374', '#282e56'], dustLine: '#1e2446',
    stone: ['#2a2840', '#242238', '#302e48', '#1e1c32'], stoneFleck: '#4a4870',
    rock: ['#a8b0d8', '#9aa2ca', '#b6bee4', '#8c94bc'], rockEdge: '#6a729a',
    oreBase: ['#262440', '#201e38', '#2c2a48'],
    deep: ['#0c0c18', '#10101e', '#0a0a14'], deepVein: '#2a2a5a',
  },
  tide: {
    redTop: ['#ece4cc', '#e2d8bc', '#f4eedc', '#d8ccae', '#faf6ea'],
    redSide: ['#cfc2a2', '#c4b694', '#d8ccae', '#b8aa88'],
    dust: ['#b8a888', '#ac9c7c', '#c4b494', '#a09070'], dustLine: '#8a7a5c',
    stone: ['#3e4a52', '#36424a', '#46525a', '#2e3a42'], stoneFleck: '#62707a',
    rock: ['#9aa8b0', '#8c9aa2', '#a8b6be', '#7e8c94'], rockEdge: '#5e6c74',
    oreBase: ['#34404a', '#2e3a44', '#3a4652'],
    deep: ['#0e1418', '#12181e', '#0a1014'], deepVein: '#1e3a4a',
  },
  ring: {
    redTop: ['#d8a64a', '#cc9a40', '#e2b258', '#c08e38', '#ecc068'],
    redSide: ['#b0802e', '#a47628', '#ba8a36', '#966a22'],
    dust: ['#8e6624', '#845c1e', '#987028', '#7a541a'], dustLine: '#6a4814',
    stone: ['#4a3626', '#3e2d20', '#56402e', '#33261a'], stoneFleck: '#6a5038',
    rock: ['#c8b8a0', '#bcac94', '#d4c4ac', '#b0a088'], rockEdge: '#8a7a62',
    oreBase: ['#3d2d22', '#35271e', '#453428'],
    deep: ['#1a120c', '#20160e', '#140e08'], deepVein: '#4a2a10',
  },
};

// Sky and light. sun: null = colour from the star's temperature.
const SKIES = {
  mars: {
    top: 0x020106, horizon: 0x4a2216, fog: 0xb08262, stars: 1, sun: 0xffe2c4, sunI: 2.6,
    hemi: [0x8a6a8a, 0x3a1a10, 0.9], amb: [0xc08870, 0.45], exposure: 1.05, bodies: ['marsMoons', 'andromeda'],
  },
  moon: {
    top: 0x000000, horizon: 0x07070a, fog: 0x07070a, stars: 1, sun: 0xfff6ea, sunI: 3.2,
    hemi: [0x8a8f9a, 0x2a2a2c, 0.55], amb: [0x9aa0b0, 0.3], exposure: 1.0, bodies: ['earth'],
  },
  europa: {
    top: 0x010208, horizon: 0x0b0f1a, fog: 0x0b0f1a, stars: 1, sun: 0xfff6ea, sunI: 2.0,
    hemi: [0xc9a27a, 0x1c2230, 0.75], amb: [0x8a9ab8, 0.35], exposure: 1.1, bodies: ['jupiter', 'io'],
  },
  proxima: {
    top: 0x0c0510, horizon: 0x5e2a30, fog: 0x4e2228, stars: 0.7, sun: null, sunI: 2.6,
    hemi: [0x9a5a6a, 0x2a1214, 0.85], amb: [0xc07a70, 0.45], exposure: 1.1, bodies: ['alphaCen'],
  },
  trappist1e: {
    top: 0x1a0910, horizon: 0x8a4020, fog: 0x6e3420, stars: 0.35, sun: null, sunI: 2.4,
    hemi: [0xb06a4a, 0x2a1a14, 0.95], amb: [0xd08a60, 0.5], exposure: 1.15, bodies: ['neighbours'],
  },
  lhs1140b: {
    top: 0x6a5a7c, horizon: 0xe2ae92, fog: 0xcf9f88, stars: 0, sun: null, sunI: 2.2,
    hemi: [0xf4dccc, 0x7a8a9a, 1.0], amb: [0xf0e2da, 0.6], exposure: 0.95, bodies: [],
  },
  glass: {
    top: 0x060a22, horizon: 0x2a3a7a, fog: 0x2a3a74, stars: 0.8, sun: null, sunI: 3.0,
    hemi: [0x8aa0ff, 0x1a1a3a, 0.95], amb: [0x9ab0ff, 0.5], exposure: 1.05, bodies: ['milkyway'],
  },
  tide: {
    top: 0x3a6ab0, horizon: 0xb8d8f0, fog: 0xa8c8e0, stars: 0.15, sun: null, sunI: 2.0,
    hemi: [0xd8ecff, 0x3a5a6a, 0.8], amb: [0xd0e4f4, 0.4], exposure: 0.85, bodies: ['milkyway'],
  },
  ring: {
    top: 0x1a1030, horizon: 0xc88a5a, fog: 0xb07a50, stars: 0.6, sun: null, sunI: 2.8,
    hemi: [0xffd8a8, 0x3a2414, 0.95], amb: [0xf0c898, 0.5], exposure: 1.05, bodies: ['milkyway', 'ring'],
  },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function worldParams(wid) {
  const p = typeof wid === 'object' ? wid : planetById(wid), r = p.real, id = p.like || baseOf(p.id);
  const g = r.gravity;
  // Mountains are lower on heavy worlds and taller on light ones.
  const lift = clamp(Math.sqrt(0.38 / g), 0.45, 1.6);
  const t = {
    amp: 9 * lift, ridge: 7 * lift, freq: 0.011,
    cell: 56, craterChance: 0.58, craterMin: 6, craterVar: 9, craterDepth: 0.6, crystalCrater: 0.28,
    floorIce: 1, cracks: false, sea: 0, iceShell: 0, rocks: 1, glassRims: false, snowCaps: false,
  };
  if (r.air === 'none') { t.craterChance = 0.85; t.cell = 40; t.craterVar = 12; }   // no air: nothing wears craters away
  if (r.air === 'thick') { t.craterChance = 0.25; t.craterDepth = 0.4; }
  // real landscapes (see landShape in world.js)
  if (id === 'mars') t.land = {
    volcano: { big: { x: 105, z: -85, r: 82, hgt: 24 }, cell: 420, chance: 0.55, rMin: 60, rVar: 40, hMin: 18, hVar: 8 },
    canyon: { f: 0.0032, w: 0.2, floor: 9, depth: 99, strata: true }, mesa: { f: 0.0045, near: [-70, 58] }, dunes: { near: [52, 62] },
    frostAbove: 48, strata: 'mars', cap: { z: -300 }, tracks: true, green: true,
  };
  if (id === 'moon') t.land = { mare: true, rays: true, canyon: { f: 0.004, w: 0.05, floor: 10, depth: 7 } };
  if (id === 'europa') t.land = { chaos: true };
  if (id === 'proxima') t.land = { volcano: { cell: 150, chance: 0.6, rMin: 16, rVar: 14, hMin: 9, hVar: 9 } };
  if (id === 'trappist1e') t.land = { beach: true, mesa: { f: 0.006, coast: true, scale: 0.8 }, strata: 'grey' };
  if (id === 'glass') { t.land = { mesa: { f: 0.006, scale: 1.1 }, strata: 'grey', volcano: { cell: 220, chance: 0.5, rMin: 24, rVar: 18, hMin: 10, hVar: 10 }, rays: true }; t.crystalCrater = 0.7; }
  if (id === 'tide') { t.sea = 31; t.liquid = true; t.rocks = 0.5; t.land = { beach: true, mesa: { f: 0.006, coast: true, scale: 1.2 }, strata: 'grey' }; }
  if (id === 'ring') t.land = { dunes: {}, mesa: { f: 0.004 }, strata: 'mars', canyon: { f: 0.0035, w: 0.15, floor: 10, depth: 99, strata: true } };
  if (id === 'lhs1140b') t.land = { canyon: { f: 0.005, w: 0.06, floor: 8, depth: 12, strata: true }, mesa: { f: 0.005, scale: 0.9 }, strata: 'ice', frostAbove: 40 };
  if (id === 'moon') { t.glassRims = true; t.floorIce = 0.6; }
  if (id === 'europa') { t.craterChance = 0.18; t.cracks = true; t.iceShell = 7; t.amp *= 0.35; t.ridge *= 0.4; t.rocks = 0.5; }
  if (id === 'proxima') { t.freq = 0.016; t.amp *= 1.35; t.ridge *= 1.4; t.sea = 28; t.liquid = true; t.lava = true; }
  if (r.water && id === 'trappist1e') { t.sea = 29; t.rocks = 0.6; t.liquid = true; }
  if (id === 'lhs1140b') { t.sea = 29; t.snowCaps = true; t.rocks = 0.6; t.liquid = true; }

  // Ores follow density (iron, gold) and cold (ice). Thresholds: lower = more common.
  const ores = {
    iron: clamp(0.52 + (3.93 - r.density) * 0.045, 0.42, 0.6),
    ice: clamp(0.66 + (r.tempC + 65) * 0.004 - (r.water ? 0.1 : 0), 0.5, 0.82),
    crystal: id === 'moon' ? 0.7 : id === 'glass' ? 0.56 : 0.64,
    gold: p.rare.some(x => x.ore === 'gold') ? clamp(0.8 - (r.density - 5) * 0.08, 0.68, 0.8) : 2,
    salt: p.rare.some(x => x.ore === 'salt'),
    glass: p.rare.some(x => x.ore === 'glass'),
  };

  const sky = { ...SKIES[id] };
  const sc = starColor(r.star.teff);
  if (sky.sun == null) sky.sun = (Math.round(sc[0] * 255) << 16) | (Math.round((0.15 + 0.85 * sc[1]) * 255) << 8) | Math.round((0.2 + 0.8 * sc[2]) * 255);
  sky.starRGB = sc;
  sky.sunDeg = starSizeDeg(p);

  const pal = { ...(PALS[id] || {}) };
  if (p.custom) wildLook(p.custom, t, ores, sky, pal);
  return { planet: p, terrain: t, ores, sky, pal, gravity: g };
}

// ---------------------------------------------------------------- wild worlds: the planet maker's choices
// c: { hue, sat, sky, things, hills, sea, rich, rare }  (see wilds.js)
function hexHsl(n) {
  const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hslHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s = clamp(s, 0, 1); l = clamp(l, 0, 1);
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return (f(0) << 16) | (f(8) << 8) | f(4);
}
// give a colour a new hue, keeping how light it is
export function recolour(n, hue, sat = 1, mix = 1) {
  const [h, s, l] = hexHsl(n);
  if (hue == null) return n;
  const dh = ((hue - h + 540) % 360) - 180;
  return hslHex(h + dh * mix, s + (Math.max(0.35, s) * sat - s) * mix, l);
}
const SURFACE_KEYS = new Set(['redTop', 'redSide', 'dust', 'dustLine', 'rock', 'rockEdge']);
function wildLook(c, t, ores, sky, pal) {
  // land
  const hills = c.hills == null ? 1 : c.hills;
  t.amp *= hills; t.ridge *= hills;
  if (t.land && t.land.volcano && t.land.volcano.big) { t.land = { ...t.land, volcano: { ...t.land.volcano } }; delete t.land.volcano.big; }
  if (t.land && t.land.cap) { t.land = { ...t.land }; delete t.land.cap; delete t.land.tracks; }
  if (c.sea === 'none') { t.sea = 0; t.liquid = false; t.lava = false; }
  if (c.sea === 'water') { t.sea = 29; t.liquid = true; t.lava = false; }
  if (c.sea === 'lava') { t.sea = 28; t.liquid = true; t.lava = true; }
  // ores: richer planets have more of everything good
  const k = (c.rich || 1) - 1;
  ores.iron -= 0.03 * k; ores.crystal -= 0.035 * k; ores.ice -= 0.02 * k;
  if (c.rare === 'gold') ores.gold = 0.72 - 0.035 * k;
  if (c.rare === 'salt') ores.salt = true;
  if (c.rare === 'glass') ores.glass = true;
  if (c.rare === 'crystal') ores.crystal -= 0.04;
  // colours of the ground (the surface fully, the deep rock a little)
  if (c.hue != null) {
    const base = { ...MARS_LIKE, ...pal };
    for (const key in base) {
      const v = base[key], mix = SURFACE_KEYS.has(key) ? 1 : key === 'stone' || key === 'stoneFleck' || key === 'oreBase' || key === 'deep' || key === 'deepVein' ? 0.35 : 0;
      if (!mix) continue;
      const tint = (hx) => '#' + recolour(parseInt(hx.slice(1), 16), c.hue, c.sat == null ? 1 : c.sat, mix).toString(16).padStart(6, '0');
      pal[key] = Array.isArray(v) ? v.map(tint) : tint(v);
    }
  }
  // sky
  if (c.sky != null) {
    for (const key of ['horizon', 'fog']) sky[key] = recolour(sky[key], c.sky, 1.1, 1);
    sky.top = recolour(sky.top, c.sky, 1, 0.8);
    sky.hemi = [recolour(sky.hemi[0], c.sky, 1, 0.6), sky.hemi[1], sky.hemi[2]];
    sky.amb = [recolour(sky.amb[0], c.sky, 1, 0.5), sky.amb[1]];
    if (c.sun != null) sky.sun = recolour(0xfff0dc, c.sun, 0.6, 0.5);
  }
  sky.bodies = (sky.bodies || []).filter(b => b !== 'jupiter' && b !== 'io' && b !== 'neighbours' && b !== 'earth');
  if (c.things) sky.bodies = { none: [], moons: ['marsMoons'], rings: ['ring', 'milkyway'], galaxy: ['milkyway', 'andromeda'] }[c.things] || sky.bodies;
}
// the Mars colours (the base every palette starts from); a copy of the surface part of textures.js
const MARS_LIKE = {
  redTop: ['#c4562a', '#b84d25', '#d0663a', '#a94422', '#d9764a'],
  redSide: ['#9e3f20', '#8f381c', '#ab4a28', '#7e3218'],
  dust: ['#8a3a1e', '#7a331b', '#954426', '#6e2d18'],
  stone: ['#4a3632', '#3e2d2a', '#56403a', '#33262a'],
  rock: ['#958a84', '#877b75', '#a39892', '#7a6e68'],
  oreBase: ['#3d2d33', '#352730', '#45343a'],
  deep: ['#1d1416', '#241a1b', '#181012'],
  dustLine: '#62291a', stoneFleck: '#6a5048', rockEdge: '#5e524d', deepVein: '#4a1612',
};
