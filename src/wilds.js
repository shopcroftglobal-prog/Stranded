// Your own planet (Version 40).
// Once you have been to all six starting worlds, wild space opens on the star map: planets
// nobody has claimed yet. Fly to one, beat its guardians to conquer it, give it a name and
// make it your own with the planet maker (kind of land, ground and sky colours, mountains,
// seas, gravity, which rare ore and how much). Build your base there and share the planet:
// other pilots can fly to it, mine it and play on it, with your colours and your base.
import { PLANETS, addWorld, planetById } from './planets.js';
import { STARS, ENGINE_NEED } from './starmap.js';
import { RARE_OF } from './adventure.js';
import { WORLD_POWER, profile, saveProfile } from './profile.js';
import { worldParams } from './looks.js';
import { cleanText } from './chatfilter.js';

export const FIRST_SIX = ['mars', 'moon', 'europa', 'proxima', 'trappist1e', 'lhs1140b'];
export const KINDS = { mars: 'Red desert', moon: 'Grey craters', europa: 'Cracked ice', proxima: 'Fire hills', trappist1e: 'Rocky shores', lhs1140b: 'Frozen canyons', glass: 'Crystal peaks', tide: 'Ocean islands', ring: 'Golden dunes' };
export const GROUNDS = [['As it is', null], ['Red', 5], ['Orange', 28], ['Yellow', 52], ['Green', 115], ['Teal', 172], ['Blue', 215], ['Purple', 272], ['Pink', 325], ['Grey', -1]];
export const SKYS = [['As it is', null], ['Red', 0], ['Orange', 25], ['Gold', 45], ['Green', 130], ['Teal', 178], ['Blue', 212], ['Purple', 265], ['Pink', 320]];
export const THINGS = { none: 'Nothing', moons: 'Two small moons', rings: 'Huge rings', galaxy: 'A galaxy' };
export const HILLS = [['Flat', 0.35], ['Low', 0.7], ['Normal', 1], ['Tall', 1.5], ['Huge', 2.1]];
export const GRAVITY = [['Light', 0.3], ['Normal', 0.7], ['Heavy', 1.3]];
export const SEAS = { none: 'No seas', water: 'Water seas', lava: 'Lava seas' };
export const RARES = { gold: 'Gold', crystal: 'Purple crystal', salt: 'Salt crystals', glass: 'Glass' };
export const RICH = [['Some', 1], ['Lots', 2], ['Loads', 3]];
const RARE_WHY = { gold: 'Gold veins, deep down.', crystal: 'Lots of purple crystal.', salt: 'Salt crystals in the rock.', glass: 'Glass in the craters.' };
const HOW_MANY = 5;
const ID_OK = /^wild[a-z0-9]{1,18}$/;

// pilots out in wild space when you play offline (their planets are always there to visit)
export const SAMPLE_PLANETS = [
  { id: 'wilddash', seed: 4242, like: 'trappist1e', name: 'Sunny Rock', owner: { name: 'Dash' }, c: { hue: 48, sky: 205, things: 'moons', hills: 1.2, sea: 'water', grav: 0.7, rich: 3, rare: 'gold' }, base: { sample: true, fx: -30, fz: 30 } },
  { id: 'wildnova', seed: 9090, like: 'glass', name: 'Pink Peaks', owner: { name: 'Nova' }, c: { hue: 325, sky: 265, things: 'rings', hills: 1.8, sea: 'none', grav: 0.3, rich: 3, rare: 'crystal' }, base: { sample: true, fx: 26, fz: -28 } },
];

function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const hueOf = (list, v) => (list.find(x => x[1] === v) || list[0])[0];

// a wild planet nobody has claimed yet, made from a number
function wildDef(i) {
  const s = (profile.wildSeed * 31 + i * 7919) >>> 0, r = rng(s);
  const like = pick(r, Object.keys(KINDS));
  const c = {
    hue: pick(r, GROUNDS.slice(1, 9))[1], sky: pick(r, SKYS.slice(1))[1], things: pick(r, Object.keys(THINGS)),
    hills: pick(r, [0.7, 1, 1.5]), sea: like === 'tide' ? 'water' : pick(r, ['none', 'none', 'water', 'lava']), grav: pick(r, [0.3, 0.7, 0.7, 1.3]), rich: 1 + Math.floor(r() * 2), rare: pick(r, Object.keys(RARES)),
  };
  return { id: `wild${profile.wildSeed.toString(36)}${i}`, seed: s % 900000 + 1000, like, name: `Wild world ${i + 1}`, owner: null, c };
}

// turn a saved planet into a world the game can fly to and play on
function planetOf(d) {
  const T = PLANETS.find(p => p.id === d.like) || PLANETS[0], c = d.c || {}, r = rng(d.seed);
  const teff = 3000 + Math.floor(r() * 4200);
  const mine = !!(d.owner && d.owner.me);
  return {
    id: d.id, wild: true, like: d.like, seed: d.seed, name: d.name, owner: d.owner || null, mine, base: d.base || null, custom: c,
    blurb: d.owner ? `${mine ? 'Your planet' : `${d.owner.name}'s planet`} out in wild space. ${KINDS[d.like]}, ${SEAS[c.sea || 'none'].toLowerCase()}, rich in ${RARES[c.rare || 'crystal'].toLowerCase()}.` : `A wild planet nobody has claimed yet. ${KINDS[d.like]}. Beat its guardians and it is yours.`,
    real: {
      gravity: c.grav || T.real.gravity, radius: 0.6 + r() * 0.9, density: T.real.density, tempC: T.real.tempC, air: T.real.air, water: c.sea === 'water',
      star: { name: 'a wild star', teff, radius: 0.5 + r() * 0.9 }, orbitAU: 0.1 + r() * 1.6,
      distanceText: 'Out in wild space, about 140 light years from Earth (a made-up world)',
      yearText: 'Nobody has timed its days and years yet.',
    },
    surface: T.surface, sky: THINGS[c.things || 'none'] === 'Nothing' ? 'Just stars.' : `${THINGS[c.things]} in the sky.`,
    rare: [{ ore: c.rare || 'crystal', why: RARE_WHY[c.rare || 'crystal'] }],
  };
}
export function register(d) {
  if (!d || !ID_OK.test(d.id) || !KINDS[d.like]) return null;
  const p = addWorld(planetOf(d));
  if (!STARS.wild.worlds.includes(d.id)) STARS.wild.worlds.push(d.id);
  ENGINE_NEED[d.id] = 3;
  const rare = d.c && d.c.rare;
  RARE_OF[d.id] = rare === 'gold' || rare === 'salt' || rare === 'glass' ? [rare] : [];
  WORLD_POWER[d.id] = 2.4;
  return p;
}
// called once at start, before any world is picked
export function bootWilds() {
  if (!profile.wildSeed) { profile.wildSeed = 1 + Math.floor(Math.random() * 1e6); saveProfile(); }
  profile.wilds = profile.wilds || {};
  profile.wildsSeen = profile.wildsSeen || {};
  for (let i = 0; i < HOW_MANY; i++) { const d = wildDef(i); register(profile.wilds[d.id] || d); }
  for (const d of SAMPLE_PLANETS) register(d);
  for (const d of Object.values(profile.wildsSeen)) register(d);
  for (const d of Object.values(profile.wilds)) register(d);
}

export function createWilds(G) {
  let fight = null, draft = null, sharing = false;
  const open = () => FIRST_SIX.every(id => profile.visited[id]) || !!profile.testAll;
  const here = () => { const p = G.look && G.look.planet; return p && p.wild ? p : null; };
  const defOf = (id) => profile.wilds[id] || profile.wildsSeen[id] || SAMPLE_PLANETS.find(d => d.id === id) || (() => { for (let i = 0; i < HOW_MANY; i++) { const d = wildDef(i); if (d.id === id) return d; } return null; })();
  const mineList = () => Object.values(profile.wilds).filter(d => d.owner && d.owner.me);
  const unclaimed = () => { const out = []; for (let i = 0; i < HOW_MANY; i++) { const d = wildDef(i); if (!(profile.wilds[d.id] && profile.wilds[d.id].owner)) out.push(d); } return out; };
  const net = () => (G.social && G.social.net ? G.social.net() : null);

  // ---------------------------------------------------------------- conquering: beat the guardians
  const WAVES = [4, 6, 5];
  function startClaim() {
    const p = here();
    if (!p || p.owner) return;
    if (!G.state.won) { G.toast('Land your ship properly first.'); return; }
    if (fight) return;
    if (G.creative()) { claimed(p); return; }
    if (G.calmPlace()) { G.toast('You cannot fight here.'); return; }
    fight = { id: p.id, wave: 0, need: 0, kills: 0, wait: 0 };
    G.closePanels();
    nextWave();
  }
  function nextWave() {
    fight.wave++; fight.kills = 0;
    const n = WAVES[fight.wave - 1], last = fight.wave === WAVES.length, types = ['biter', 'roller', 'spitter', 'bat'];
    const P = G.player.pos;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + Math.random(), r = 15 + Math.random() * 6, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      const e = G.adv.spawnEnemy(types[(k + fight.wave) % 4], { visitor: true, n: 18 + fight.wave * 6, big: last && k === 0, spot: { x, y: G.adv.surface(x, z) + 1, z } });
      e.guard = true; e.aggro = true; if (last && k === 0) e.name = 'Planet guardian';
    }
    fight.need = n;
    G.sfx.roar(); G.shake(0.2);
    G.banner(last ? 'The planet guardian!' : `Guardians: ${fight.wave} of ${WAVES.length}`, last ? 'The biggest guardian and its friends. Beat them and the planet is yours.' : `${n} guardians want to keep this planet wild. Beat them all.`);
  }
  function onKill(e) {
    if (!fight || !e.guard) return;
    fight.kills++;
    if (fight.kills >= fight.need) {
      if (fight.wave >= WAVES.length) { const p = here(); fight = null; if (p) claimed(p); }
      else { fight.wait = 3; G.toast('Guardians beaten. More are coming...'); }
    }
  }
  function update(dt) {
    if (!fight) return;
    if (!here() || here().id !== fight.id) { fight = null; return; }
    if (fight.wait > 0) { fight.wait -= dt; if (fight.wait <= 0) nextWave(); return; }
    // all the guardians are gone but not beaten (you fell, or went away): try again
    if (!G.adv.enemies.some(e => e.guard) && fight.kills < fight.need) { fight = null; G.toast('The guardians won this time. Rest, then try again from the Planets page.'); }
  }
  function claimed(p) {
    const d = { ...(defOf(p.id) || {}), id: p.id, seed: p.seed, like: p.like, c: { ...p.custom }, name: p.name, owner: { me: true, name: G.pilotName() }, claimed: Date.now() };
    d.name = `${G.pilotName()}'s world`.slice(0, 24);
    profile.wilds[p.id] = d; profile.coins += 500; saveProfile();
    register(d);
    G.give('gem', 2, true);
    G.badge('claim'); G.track('boss'); G.sfx.win();
    G.banner('This planet is yours!', 'You beat the guardians. +500 coins and 2 Gems. Now give it a name and make it look the way you want.');
    G.relandHere(true);
    setTimeout(() => { G.openBook('_wild'); }, 2600);
  }

  // ---------------------------------------------------------------- the planet maker
  function startDraft(p) { const d = defOf(p.id); draft = { id: p.id, name: d.name, like: d.like, c: { hue: null, sky: null, things: 'none', hills: 1, sea: 'none', grav: 0.7, rich: 1, rare: 'crystal', ...d.c } }; }
  function save() {
    if (!draft) return;
    const d = profile.wilds[draft.id]; if (!d) return;
    const nm = cleanText(draft.name || '', 24).text.replace(/\*+/g, '').trim();
    d.name = nm || d.name; d.like = draft.like; d.c = { ...draft.c }; d.changed = Date.now();
    saveProfile(); register(d);
    G.sfx.install(); G.track('build', 5);
    G.toast(`${d.name} is ready. Landing again to see it...`);
    G.relandHere(false);
    if (d.shared) share(d.id, true);
    draft = null;
  }
  // a little picture of the planet: sky, sun, hills, sea
  function preview(cv) {
    const d = draft, p = planetOf({ id: 'wildpreview', seed: 1, like: d.like, name: d.name, owner: null, c: d.c });
    const w = worldParams(p), x = cv.getContext('2d'), W = cv.width, H = cv.height;
    const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
    const g = x.createLinearGradient(0, 0, 0, H * 0.7); g.addColorStop(0, hex(w.sky.top)); g.addColorStop(1, hex(w.sky.horizon));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (w.sky.stars > 0.3) for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + (i % 5) / 8})`; x.fillRect((i * 53) % W, (i * 29) % (H * 0.5), 1, 1); }
    x.fillStyle = hex(w.sky.sun); x.beginPath(); x.arc(W * 0.78, H * 0.22, 9, 0, Math.PI * 2); x.fill();
    const b = w.sky.bodies || [];
    if (b.includes('marsMoons')) { x.fillStyle = '#b5a597'; x.beginPath(); x.arc(W * 0.2, H * 0.18, 6, 0, 7); x.fill(); x.beginPath(); x.arc(W * 0.33, H * 0.3, 3, 0, 7); x.fill(); }
    if (b.includes('ring')) { x.strokeStyle = 'rgba(230,215,190,0.6)'; x.lineWidth = 5; x.beginPath(); x.ellipse(W * 0.4, H * 0.62, W * 0.7, H * 0.2, -0.18, Math.PI * 1.05, Math.PI * 1.95); x.stroke(); x.lineWidth = 1; }
    if (b.includes('andromeda')) { x.fillStyle = 'rgba(210,220,255,0.55)'; x.beginPath(); x.ellipse(W * 0.25, H * 0.2, 16, 6, -0.4, 0, 7); x.fill(); }
    const top = w.pal.redTop || ['#c4562a'], side = w.pal.redSide || ['#9e3f20'];
    const amp = Math.min(1.6, w.terrain.amp / 9) * H * 0.16, sea = w.terrain.liquid ? H * 0.8 : H + 10;
    for (let i = 0; i < W; i += 4) {
      const h = H * 0.66 - (Math.sin(i * 0.035 + 1) * 0.6 + Math.sin(i * 0.11) * 0.3 + Math.sin(i * 0.017) * 0.8) * amp;
      x.fillStyle = side[(i / 4) % side.length]; x.fillRect(i, h + 4, 4, H - h);
      x.fillStyle = top[(i / 4) % top.length]; x.fillRect(i, h, 4, 4);
    }
    if (w.terrain.liquid) { x.fillStyle = w.terrain.lava ? 'rgba(255,110,30,0.9)' : 'rgba(40,140,170,0.85)'; x.fillRect(0, sea, W, H - sea); }
  }
  function renderMaker(L, p) {
    if (!draft || draft.id !== p.id) startDraft(p);
    const box = document.createElement('div'); box.className = 'full maker';
    box.innerHTML = `<h3 class="jobHead">Planet maker</h3>
      <div class="mkTop"><canvas id="mkPrev" width="240" height="140"></canvas>
      <div><label class="sub">Name of your planet</label><input id="mkName" maxlength="24"><p class="sub">Everything you pick shows up when you press Save: the ground and sky colours, the hills and seas, how heavy it feels and how much rare ore is in the ground.</p></div></div>
      <div id="mkRows"></div>
      <div class="pRow"><button id="mkSave" class="big">Save my planet</button><button id="mkReset" class="ghost">Undo changes</button></div>`;
    L.appendChild(box);
    const nm = box.querySelector('#mkName'); nm.value = draft.name; nm.oninput = () => { draft.name = nm.value; };
    nm.onkeydown = (e) => e.stopPropagation();
    const rows = box.querySelector('#mkRows');
    const row = (label, opts, get, set) => {
      const r = document.createElement('div'); r.className = 'mkRow';
      r.innerHTML = `<b>${label}</b><span></span>`;
      for (const [txt, v] of opts) {
        const b = document.createElement('button'); b.textContent = txt; b.className = get() === v ? 'on' : '';
        b.onclick = (e) => { e.stopPropagation(); set(v); G.sfx.click(); renderRows(); };
        r.lastChild.appendChild(b);
      }
      rows.appendChild(r);
    };
    const C = draft.c;
    function renderRows() {
      rows.innerHTML = '';
      row('Kind of land', Object.entries(KINDS).map(([k, v]) => [v, k]), () => draft.like, (v) => { draft.like = v; });
      row('Ground colour', GROUNDS.map(([t, v]) => [t, v]), () => (C.sat === 0 ? -1 : C.hue), (v) => { if (v === -1) { C.hue = 30; C.sat = 0; } else { C.hue = v; C.sat = 1; } });
      row('Sky colour', SKYS, () => C.sky, (v) => { C.sky = v; C.sun = v; });
      row('In the sky', Object.entries(THINGS).map(([k, v]) => [v, k]), () => C.things, (v) => { C.things = v; });
      row('Mountains', HILLS, () => C.hills, (v) => { C.hills = v; });
      row('Seas', Object.entries(SEAS).map(([k, v]) => [v, k]), () => C.sea, (v) => { C.sea = v; });
      row('Gravity', GRAVITY, () => C.grav, (v) => { C.grav = v; });
      row('Rare ore', Object.entries(RARES).map(([k, v]) => [v, k]), () => C.rare, (v) => { C.rare = v; });
      row('How much ore', RICH, () => C.rich, (v) => { C.rich = v; });
      try { preview(box.querySelector('#mkPrev')); } catch (e) { }
    }
    renderRows();
    box.querySelector('#mkSave').onclick = (e) => { e.stopPropagation(); save(); };
    box.querySelector('#mkReset').onclick = (e) => { e.stopPropagation(); draft = null; G.renderBook(); };
  }

  // ---------------------------------------------------------------- sharing your planet
  async function share(id, quiet) {
    const d = profile.wilds[id]; if (!d) return;
    const n = net();
    if (!n) { if (!quiet) G.toast('Sharing your planet needs the online game (the Claude link).'); return; }
    if (sharing) return; sharing = true;
    const snap = G.look.planet.id === id ? G.baseSnapshot() : null;
    const doc = { id: d.id, seed: d.seed, like: d.like, name: d.name, c: d.c, by: G.pilotName(), t: Date.now() };
    if (snap) doc.base = { fx: snap.fx, fz: snap.fz, blocks: snap.blocks };
    else if (d.lastBase) doc.base = d.lastBase;
    try {
      await n.db.collection('planets').doc(n.me).set(doc);
      d.shared = Date.now(); if (doc.base) d.lastBase = doc.base; saveProfile();
      if (!quiet) { G.sfx.win(); G.toast(`${d.name} is shared. Other pilots can fly there now.`); }
      if (G.social.refresh) G.social.refresh('planets');
    } catch (e) { if (!quiet) G.toast("Couldn't share your planet right now."); }
    sharing = false; G.renderBook();
  }
  // other pilots' planets: from the server when online, and Dash's and Nova's always
  function others() {
    const out = SAMPLE_PLANETS.map(d => ({ ...d, sample: true }));
    const n = net();
    if (n && G.social.fetchOnce) {
      const c = G.social.fetchOnce('planets', async () => {
        const s = await n.db.collection('planets').orderBy('t', 'desc').limit(20).get();
        return s.docs.filter(x => x.id !== n.me).map(x => x.data());
      }, 60000);
      for (const doc of c.data || []) {
        if (!doc || !ID_OK.test(doc.id) || !KINDS[doc.like]) continue;
        const d = { id: doc.id, seed: (doc.seed >>> 0) % 1000000, like: doc.like, name: cleanText(String(doc.name || ''), 24).text || 'A planet', owner: { name: cleanText(String(doc.by || ''), 24).text || 'A pilot' }, c: clean(doc.c), base: doc.base && Array.isArray(doc.base.blocks) ? { fx: +doc.base.fx || 0, fz: +doc.base.fz || 0, blocks: doc.base.blocks.slice(0, 96000).map(Number) } : null };
        if (profile.wilds[d.id]) continue;
        out.unshift(d);
      }
    }
    return out;
  }
  function clean(c) {
    c = c || {};
    const num = (v, lo, hi, def) => (typeof v === 'number' && v >= lo && v <= hi ? v : def);
    return { hue: c.hue == null ? null : num(c.hue, 0, 360, null), sat: num(c.sat, 0, 1, 1), sky: c.sky == null ? null : num(c.sky, 0, 360, null), sun: c.sun == null ? null : num(c.sun, 0, 360, null), things: THINGS[c.things] ? c.things : 'none', hills: num(c.hills, 0.2, 2.5, 1), sea: SEAS[c.sea] ? c.sea : 'none', grav: num(c.grav, 0.2, 1.5, 0.7), rich: num(c.rich, 1, 3, 1), rare: RARES[c.rare] ? c.rare : 'crystal' };
  }
  // before flying to someone else's planet, keep its look so it loads again next time
  function remember(d) {
    if (d.sample || profile.wilds[d.id]) return;
    const keep = { ...d }; delete keep.sample;
    profile.wildsSeen[d.id] = keep; saveProfile(); register(keep);
  }

  // ---------------------------------------------------------------- star map rows
  function mapRows(list, hereId, fly) {
    const head = document.createElement('div'); head.className = 'recipe wildHead';
    if (!open()) {
      const n = FIRST_SIX.filter(id => profile.visited[id]).length;
      head.innerHTML = `<div class="dot" style="background:#3a3046"></div><div><div class="nm">Wild space <small class="sub">locked</small></div><div class="note">Visit all six starting worlds to find the way into wild space (${n} of 6). Planets out there have no owner yet: conquer one and make it your own.</div></div>`;
      list.appendChild(head); return;
    }
    head.innerHTML = '<div><div class="nm">Wild space</div><div class="note">Made-up planets 140 light years out. Unclaimed ones have guardians: beat them and the planet is yours. Needs the Star engine.</div></div>';
    list.appendChild(head);
    const add = (d, tag) => {
      const p = planetById(d.id); if (!p || p.id !== d.id) return;
      const c = G.canFly(hereId, d.id);
      const row = document.createElement('div'); row.className = 'recipe' + (d.id === hereId ? ' part' : '');
      const w = worldParams(d.id);
      row.innerHTML = `<div class="dot" style="background:#${w.sky.horizon.toString(16).padStart(6, '0')};box-shadow:inset 0 -7px 0 ${(w.pal.redTop || ['#c4562a'])[0]}"></div><div><div class="nm"></div><div class="note"></div></div>`;
      row.querySelector('.nm').innerHTML = `${esc(p.name)} <small class="${tag === 'yours' ? 'good' : 'sub'}">${tag}</small>`;
      row.querySelector('.note').textContent = `${KINDS[p.like]} · ${SEAS[p.custom.sea || 'none'].toLowerCase()} · rare: ${RARES[p.custom.rare || 'crystal'].toLowerCase()}${d.id === hereId ? '' : ` · ${c.why}`}`;
      const b = document.createElement('button'); b.textContent = d.id === hereId ? 'Here' : tag === 'yours' ? 'Fly home' : 'Fly';
      b.disabled = d.id === hereId || !c.ok;
      b.onclick = () => { remember(d); fly(d.id); };
      row.appendChild(b); list.appendChild(row);
    };
    for (const d of mineList()) add(d, 'yours');
    for (const d of unclaimed()) add(d, 'not claimed');
    for (const d of others()) { if (!planetById(d.id) || planetById(d.id).id !== d.id) register(d); add(d, `${d.owner.name}'s planet`); }
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

  // ---------------------------------------------------------------- arriving, and the base of the owner
  function onSetup(save) {
    const p = here(); if (!p || p.mine || !p.base) return;
    if (p.base.sample) { G.dashCamp(p.base.fx, p.base.fz); return; }
    if (save) return;
    const a = p.base.blocks || [];
    for (let i = 0; i + 3 < a.length; i += 4) G.world.set(a[i], a[i + 1], a[i + 2], a[i + 3], true);
  }
  function arrived(p, first) {
    if (!p.wild) return false;
    if (!p.owner) { G.banner(`${p.name}: nobody owns it`, 'Guardians live here. Open the book, Planets page, and press Claim this planet to fight them. Win and it is yours to name and shape.'); return true; }
    if (p.mine) { G.banner(`Welcome home to ${p.name}`, 'Your own planet. Change how it looks any time on the Planets page.'); return true; }
    G.banner(`Welcome to ${p.name}`, `${p.owner.name}'s planet. Mine it, play here and look at their base. Rare here: ${RARES[p.custom.rare || 'crystal'].toLowerCase()}.`);
    G.badge('visitplanet');
    if (first && p.base) { const fx = p.base.fx, fz = p.base.fz + 9; G.player.pos.x = fx + 0.5; G.player.pos.z = fz + 0.5; G.player.pos.y = G.world.surfaceY(fx, fz) + 1.2; }
    return true;
  }

  // ---------------------------------------------------------------- the Planets page in the book
  function render(sum, L) {
    const p = here();
    const row = (html, label, fn, off) => {
      const d = document.createElement('div'); d.className = 'quest';
      d.innerHTML = `<div>${html}</div>`;
      if (label) { const b = document.createElement('button'); b.textContent = label; b.disabled = !!off; b.onclick = (e) => { e.stopPropagation(); fn(); }; d.appendChild(b); }
      L.appendChild(d); return d;
    };
    if (!open()) {
      const n = FIRST_SIX.filter(id => profile.visited[id]).length;
      sum.textContent = `Visit all six starting worlds to open wild space: ${n} of 6 so far.`;
      for (const id of FIRST_SIX) row(`${profile.visited[id] ? '✔' : '○'} ${planetById(id).name}`);
      row('<span class="sub">Out in wild space are planets nobody owns. Conquer one, name it, shape it with the planet maker, build your base there and let other pilots visit.</span>');
      return;
    }
    const mine = mineList();
    sum.textContent = mine.length ? `You own ${mine.length} planet${mine.length > 1 ? 's' : ''}. Fly to wild space from your ship's star map.` : 'Wild space is open. Fly there from your ship\'s star map, beat the guardians of a planet and it is yours.';
    if (p && !p.owner) {
      const r = row(`<b>${esc(p.name)} has no owner</b><br><small class="sub">Three waves of guardians protect it. The last one is big. Win and you can name the planet and shape it.</small>`, fight ? 'Fighting...' : 'Claim this planet', startClaim, !!fight || !G.state.won);
      r.classList.add('claimRow');
    }
    if (p && p.mine) {
      renderMaker(L, p);
      const d = profile.wilds[p.id];
      row(`<b>Share ${esc(d.name)}</b><br><small class="sub">${d.shared ? `Shared. Press again after building to show your newest base.` : 'Let other pilots fly here, mine it and see your base (everything near your Home flag).'}</small>`, d.shared ? 'Share again' : 'Share my planet', () => share(p.id), !net());
      if (!net()) row('<span class="sub">Playing offline: sharing needs the online game (the Claude link). Dash and Nova\'s planets are always there to visit.</span>');
    }
    if (p && !p.mine && p.owner) row(`<b>On ${esc(p.owner.name)}'s planet</b><br><small class="sub">Everything here works like your own worlds: dig, build, fight waves. What you build stays in your own copy.</small>`);
    if (mine.length) {
      const h = document.createElement('h3'); h.className = 'jobHead'; h.textContent = 'Your planets'; L.appendChild(h);
      for (const d of mine) row(`<b>${esc(d.name)}</b> <small class="sub">${KINDS[d.like]} · ${RARES[d.c.rare || 'crystal']}${d.shared ? ' · shared' : ''}</small>`);
    }
    const h2 = document.createElement('h3'); h2.className = 'jobHead'; h2.textContent = 'Other pilots\' planets'; L.appendChild(h2);
    for (const d of others()) row(`<b>${esc(d.name)}</b> <small class="sub">by ${esc(d.owner.name)} · ${KINDS[d.like]} · rare: ${RARES[(d.c && d.c.rare) || 'crystal'].toLowerCase()}</small>`);
    row('<span class="sub">Fly to any of these from your ship\'s star map.</span>');
  }
  const status = () => (fight ? `Guardians: wave ${fight.wave} of ${WAVES.length} · ${Math.max(0, fight.need - fight.kills)} left` : '');
  const goal = () => {
    const p = here(); if (!p) return null;
    if (!p.owner) return { title: `${p.name}: nobody owns it`, lines: [KINDS[p.like], fight ? `Guardians: wave ${fight.wave} of 3` : 'Guardians are waiting'], tip: 'Open the book (B), Planets page, and press Claim this planet.' };
    return null;
  };
  return { open, render, update, onKill, mapRows, onSetup, arrived, status, goal, startClaim, share, here, mineList, unclaimed, others, get fight() { return fight; }, get draft() { return draft; }, save, startDraft, reset: () => { fight = null; } };
}
