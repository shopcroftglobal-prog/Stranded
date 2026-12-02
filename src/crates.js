// Lucky crates. You win them from bosses, weekly jobs, your daily visit and the season road,
// or buy them in the Shop with coins. Opening one spins a strip of prizes that slows to a stop.
// Every prize in a crate can also be earned by playing: nothing here is crate-only or paid-only.
import { ITEMS } from './blocks.js';
import { profile, saveProfile } from './profile.js';

export const CRATE_COINS = 150;      // price in the Shop (coins are only earned by playing)
// prize, how many, chance weight, how rare
export const CRATE_PRIZES = [
  { coins: 60, w: 18, tier: 0 }, { coins: 120, w: 12, tier: 0 },
  { item: 'iron', n: 8, w: 12, tier: 0 }, { item: 'sheet', n: 5, w: 12, tier: 0 }, { item: 'ice', n: 10, w: 10, tier: 0 },
  { item: 'fuelcell', n: 2, w: 10, tier: 0 }, { item: 'crystal', n: 4, w: 9, tier: 0 },
  { item: 'gold', n: 3, w: 7, tier: 1 }, { item: 'gem', n: 1, w: 7, tier: 1 }, { coins: 300, w: 5, tier: 1 },
  { item: 'gem', n: 3, w: 3, tier: 2 }, { item: 'shard', n: 1, w: 2.5, tier: 2 }, { item: 'scale', n: 1, w: 1.2, tier: 2 },
  { coins: 1000, w: 0.8, tier: 3 }, { item: 'pearl', n: 1, w: 0.6, tier: 3 },
];
export const TIER_NAMES = ['Common', 'Good', 'Rare', 'Super rare'];
const TIER_COL = ['#8a7a70', '#4a9ad0', '#b070ff', '#ffc23a'];

const prizeName = (p) => (p.coins ? `${p.coins} coins` : `${p.n} ${ITEMS[p.item].name}`);
function roll() {
  const sum = CRATE_PRIZES.reduce((a, p) => a + p.w, 0);
  let r = Math.random() * sum;
  for (const p of CRATE_PRIZES) { r -= p.w; if (r <= 0) return p; }
  return CRATE_PRIZES[0];
}

export function createCrates(G) {
  // G: { has, take, give, icon(k), sfx, addPanel(id), openPanel(id), closePanels(), writeSave, coinIcon }
  const el = document.createElement('div');
  el.id = 'cratePanel'; el.className = 'overlay hide';
  el.innerHTML = `<div class="dialog panel" style="width:min(640px,100%);text-align:center">
    <h2>Lucky crate</h2>
    <p class="sub" id="crateSub"></p>
    <div class="reelBox"><div class="reelMark"></div><div id="reel" class="reel"></div></div>
    <p id="crateWon" class="big"></p>
    <div class="rigbtns"><button id="crateOpen">Open a crate</button><button id="crateClose" class="ghost">Close</button></div>
    <p class="sub" style="margin-top:12px">Everything in a crate can also be won by playing. Odds: ${TIER_NAMES.map((n, i) => `${n} ${Math.round(CRATE_PRIZES.filter(p => p.tier === i).reduce((a, p) => a + p.w, 0) / CRATE_PRIZES.reduce((a, p) => a + p.w, 0) * 100)}%`).join(', ')}.</p>
  </div>`;
  document.body.appendChild(el);
  const css = document.createElement('style');
  css.textContent = `.reelBox{position:relative;overflow:hidden;height:96px;border:2px solid var(--edge);background:#140806;margin:8px 0}
  .reel{display:flex;gap:6px;position:absolute;left:0;top:8px;will-change:transform}
  .reel .card{flex:0 0 76px;height:76px;border:2px solid #4a2416;background:#22100b;display:grid;place-items:center;font-size:11px;line-height:1.1;padding:2px}
  .reel .card img{width:34px;height:34px;image-rendering:pixelated}
  .reelMark{position:absolute;left:50%;top:0;bottom:0;width:4px;margin-left:-2px;background:#ffd060;z-index:2;box-shadow:0 0 8px #ffd060}`;
  document.head.appendChild(css);
  G.addPanel('cratePanel');
  let spinning = false;
  const $ = (id) => document.getElementById(id);

  function card(p) {
    const img = p.coins ? G.coinIcon : G.icon(p.item);
    return `<div class="card" style="border-color:${TIER_COL[p.tier]}"><img src="${img}" alt=""><span>${prizeName(p)}</span></div>`;
  }
  function render() {
    const n = G.has('crate');
    $('crateSub').textContent = n ? `You have ${n} Lucky crate${n > 1 ? 's' : ''}.` : `No crates right now. Win them from bosses, weekly jobs and your daily visit, or buy one in the Shop for ${CRATE_COINS} coins.`;
    $('crateOpen').disabled = !n || spinning;
    if (!spinning && !$('reel').children.length) $('reel').innerHTML = Array.from({ length: 9 }, () => card(roll())).join('');
  }
  function open() { G.openPanel('cratePanel'); $('crateWon').textContent = ''; render(); }
  function spin() {
    if (spinning || G.has('crate') < 1) return;
    G.take('crate', 1);
    spinning = true;
    const prize = roll();
    const strip = Array.from({ length: 46 }, () => roll());
    const stop = 40; strip[stop] = prize;
    const reel = $('reel');
    reel.style.transition = 'none'; reel.style.transform = 'translateX(0px)';
    reel.innerHTML = strip.map(card).join('');
    $('crateWon').textContent = ''; render();
    const boxW = reel.parentElement.clientWidth;
    const x = -(stop * 82 + 38 - boxW / 2) + (Math.random() - 0.5) * 50;
    void reel.offsetWidth;
    reel.style.transition = 'transform 4.2s cubic-bezier(0.12, 0.7, 0.12, 1)';
    reel.style.transform = `translateX(${x}px)`;
    // tick sound as cards pass the line
    let last = 0; const t0 = performance.now();
    const tick = () => {
      if (!spinning) return;
      const m = new DOMMatrixReadOnly(getComputedStyle(reel).transform);
      const k = Math.floor(-m.m41 / 82);
      if (k !== last) { last = k; G.sfx.hit && G.sfx.hit(false); }
      if (performance.now() - t0 < 4300) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => {
      spinning = false;
      if (prize.coins) { profile.coins += prize.coins; saveProfile(); } else G.give(prize.item, prize.n, true);
      G.writeSave();
      const big = prize.tier >= 2;
      if (big) G.sfx.win(); else G.sfx.coin();
      $('crateWon').innerHTML = `<span style="color:${TIER_COL[prize.tier]}">${TIER_NAMES[prize.tier]}!</span> You got ${prizeName(prize)}.`;
      if (G.points) G.points(10);
      if (G.track) G.track('crate');
      render();
    }, 4300);
  }
  $('crateOpen').onclick = spin;
  $('crateClose').onclick = () => { if (!spinning) G.closePanels(); };
  return { open, spin, render, get spinning() { return spinning; } };
}
