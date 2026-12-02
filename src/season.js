// The season road: a free reward track that starts over every month with a new name.
// Everything you do earns season points; every 100 points opens the next of 30 prizes.
// (Only the free road for now. A paid road needs a payment service, so it is not built.)
import { ITEMS } from './blocks.js';
import { profile, saveProfile } from './profile.js';

export const SEASON_NAMES = ['Ice season', 'Comet season', 'Bloom season', 'Rain season', 'Sun season', 'Star season', 'Fire season', 'Storm season', 'Harvest season', 'Glow season', 'Shadow season', 'Snow season'];
export const TIERS = 30, PER_TIER = 100;
export const POINTS = {
  mine: 0.25, place: 0.1, make: 1, wave: 15, find: 8, boss: 40, dragon: 120, imp: 4, impcamp: 25, race: 12, racewin: 25,
  sell: 0.5, rig: 8, cook: 4, harvest: 2, fish: 4, event: 25, raider: 10, rival: 30, hatch: 60, ruin: 50, tame: 20, ride: 2,
  trade: 3, robot: 1, build: 5, scan: 1, potion: 3, breed: 8, village: 5, treasure: 20, legend: 60, castle: 15,
};
// prize for each tier (1 to 30)
export function tierPrize(n) {
  if (n === TIERS) return { coins: 1500, items: { crate: 3, gem: 5 }, big: true };
  if (n % 10 === 0) return { coins: 500, items: { crate: 2, scale: 1 }, big: true };
  if (n % 5 === 0) return { coins: 200, items: { crate: 1, gem: 2 } };
  const cycle = [{ coins: 60, items: { fuelcell: 2 } }, { coins: 80, items: { sheet: 6 } }, { coins: 100, items: { gold: 3 } }, { coins: 120, items: { gem: 1 } }];
  return cycle[(n - 1) % 4];
}
export function seasonNow(d = new Date()) {
  const id = `${d.getFullYear()}-${d.getMonth() + 1}`;
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return { id, name: SEASON_NAMES[d.getMonth()], endsIn: end - d };
}
const S = () => {
  const now = seasonNow();
  if (!profile.season || profile.season.id !== now.id) { profile.season = { id: now.id, pts: 0, claimed: {} }; saveProfile(); }
  return profile.season;
};
export const seasonTier = () => Math.min(TIERS, Math.floor(S().pts / PER_TIER));
export const seasonReady = () => { const s = S(), t = seasonTier(); let n = 0; for (let k = 1; k <= t; k++) if (!s.claimed[k]) n++; return n; };

export function createSeason(G) {
  function add(pts) {
    const s = S(), before = seasonTier();
    s.pts += pts;
    const after = seasonTier();
    if (after > before) { G.sfx.coin(); G.toast(`Season road: prize ${after} is ready! Claim it in your book (B), Season page.`); }
    saveProfile();
  }
  function track(ev, n = 1) { const p = POINTS[ev]; if (p) add(p * n); }
  function claim(k) {
    const s = S();
    if (s.claimed[k] || seasonTier() < k) return false;
    s.claimed[k] = true;
    const pr = tierPrize(k);
    profile.coins += pr.coins;
    for (const [it, n] of Object.entries(pr.items)) G.give(it, n, true);
    saveProfile(); G.writeSave(); G.sfx.coin();
    G.toast(`Season prize ${k}: ${pr.coins} coins, ${Object.entries(pr.items).map(([it, n]) => `${n} ${ITEMS[it].name}`).join(', ')}`);
    return true;
  }
  function render(sum, L) {
    const now = seasonNow(), s = S(), t = seasonTier(), d = Math.floor(now.endsIn / 86400000);
    sum.textContent = `${now.name}: a free prize road that starts over every month. Everything you do earns season points (waves, bosses, finds, jobs, races, ruins...). ${Math.floor(s.pts)} points · prize ${t} of ${TIERS} · ends in ${d} day${d === 1 ? '' : 's'}.`;
    const bar = document.createElement('div'); bar.className = 'full seasonBar';
    bar.innerHTML = `<i style="width:${Math.min(100, (s.pts % PER_TIER) / PER_TIER * 100)}%"></i><span>${t >= TIERS ? 'Road finished!' : `${Math.floor(s.pts % PER_TIER)} / ${PER_TIER} to prize ${t + 1}`}</span>`;
    L.appendChild(bar);
    const grid = document.createElement('div'); grid.className = 'full seasonGrid';
    for (let k = 1; k <= TIERS; k++) {
      const pr = tierPrize(k), open = t >= k, got = s.claimed[k];
      const c = document.createElement('button'); c.className = 'stier' + (open ? ' open' : '') + (got ? ' got' : '') + (pr.big ? ' big' : '');
      c.disabled = !open || got;
      c.innerHTML = `<b>${k}</b><span>${pr.coins}c</span>${Object.entries(pr.items).map(([it, n]) => `<span><img src="${G.icon(it)}" alt="">${n}</span>`).join('')}<em>${got ? '✓' : open ? 'Claim' : ''}</em>`;
      c.onclick = () => { claim(k); G.renderBook(); };
      grid.appendChild(c);
    }
    L.appendChild(grid);
  }
  return { add, track, claim, render };
}
