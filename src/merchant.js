// The merchant ship: a travelling shop that lands near you for 4 minutes, then flies on.
// It keeps to a clock, so it comes back every 25 minutes (real time) whether you play or not.
// It sells rare things for coins and pays double for one kind of thing each visit.
// Everything it sells can also be earned by playing.
import * as THREE from 'three';
import { ITEMS } from './blocks.js';
import { makeTrader, animate } from './characters.js';
import { profile, saveProfile } from './profile.js';

export const EVERY = 25 * 60 * 1000, STAY = 4 * 60 * 1000;
const STOCK = [
  { item: 'scale', n: 1, coins: 900 }, { item: 'shard', n: 1, coins: 650 }, { item: 'pearl', n: 1, coins: 1300 },
  { item: 'crate', n: 1, coins: 120 }, { item: 'crate', n: 3, coins: 330 }, { item: 'saddle', n: 1, coins: 120 },
  { item: 'lock', n: 3, coins: 150 }, { item: 'gem', n: 5, coins: 600 }, { item: 'fuelcell', n: 8, coins: 180 },
  { item: 'gold', n: 6, coins: 160 }, { item: 'treat', n: 3, coins: 90 }, { item: 'scanner', n: 1, coins: 250, once: true },
];
const WANTS = ['ice', 'iron', 'crystal', 'gold', 'salt', 'glass', 'rawfish', 'potato'];
const PAY = { ice: 2, iron: 3, crystal: 8, gold: 24, salt: 16, glass: 20, rawfish: 6, potato: 4 };

function seeded(n) { let h = n * 2654435761 >>> 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return h / 4294967296; }; }
export function merchantNow(now = Date.now()) {
  const k = Math.floor(now / EVERY), into = now - k * EVERY;
  return { visit: k, here: into < STAY, leavesIn: STAY - into, nextIn: EVERY - into };
}
export function stockFor(visit) {
  const r = seeded(visit + 7), pool = [...STOCK], out = [];
  while (out.length < 5) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return { items: out, wants: WANTS[Math.floor(r() * WANTS.length)] };
}
const clock = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

function makeShip() {
  const g = new THREE.Group();
  const hull = new THREE.MeshLambertMaterial({ color: 0x4a5a78 }), trim = new THREE.MeshLambertMaterial({ color: 0xe0b050 }), dark = new THREE.MeshLambertMaterial({ color: 0x1e2230 });
  const glow = new THREE.MeshLambertMaterial({ color: 0x40ffd0, emissive: 0x40ffd0, emissiveIntensity: 1.4 });
  const b = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  b(6, 2.4, 9, hull, 0, 2.2, 0); b(4.4, 1.6, 6, hull, 0, 4.1, -0.5); b(6.4, 0.3, 9.4, trim, 0, 1.0, 0);
  b(3.6, 1.0, 1.2, dark, 0, 4.2, 2.8); b(3.2, 0.7, 0.1, glow, 0, 4.3, 3.41);
  for (const s of [-1, 1]) { b(3, 0.3, 4, hull, s * 4.4, 2.6, -1); b(0.6, 0.6, 0.6, glow, s * 5.6, 2.6, -1); for (const z of [-3, 3]) b(0.4, 1.2, 0.4, dark, s * 2.4, 0.5, z); }
  b(2.4, 1.6, 0.4, dark, 0, 2.2, -4.6); b(1.6, 1.0, 0.2, new THREE.MeshLambertMaterial({ color: 0xff8a3a, emissive: 0xff6a1a, emissiveIntensity: 1.2 }), 0, 2.2, -4.85);
  // awning and stall
  b(4, 0.15, 2.2, new THREE.MeshLambertMaterial({ color: 0xc44a3a }), 0, 3.0, 5.4); b(0.15, 2, 0.15, dark, -1.9, 2, 6.3); b(0.15, 2, 0.15, dark, 1.9, 2, 6.3);
  b(3, 0.8, 0.9, new THREE.MeshLambertMaterial({ color: 0x7a5234 }), 0, 0.4, 6.2);
  const l = new THREE.PointLight(0x40ffd0, 6, 16, 1.5); l.position.set(0, 3, 6); g.add(l);
  return g;
}

export function createMerchant(G, adv) {
  const { scene, sfx } = G;
  let ship = null, man = null, at = null, visitShown = -1, t = 0, arriveT = 0;
  const el = document.createElement('div');
  el.id = 'merchantPanel'; el.className = 'overlay hide';
  el.innerHTML = `<div class="dialog panel" style="width:min(620px,100%)"><button class="close" data-close>Close</button><h2>Merchant ship</h2><p class="sub" id="merSub"></p><div id="merList"></div></div>`;
  document.body.appendChild(el);
  el.querySelector('[data-close]').onclick = () => G.closePanels();
  G.addPanel('merchantPanel');
  const $ = (id) => document.getElementById(id);

  function spot() {
    const h = G.home(), f = h.flag;
    const bx = f ? f.x + 8 : G.shipCenter.x + 14, bz = f ? f.z - 6 : G.shipCenter.z + 10;
    let x = bx, z = bz;
    if (Math.hypot(bx - G.player.pos.x, bz - G.player.pos.z) > 60) { const r = adv.ringSpot(14, 20); x = r.x; z = r.z; }
    return { x, z, y: adv.surface(x, z) };
  }
  function land() {
    at = spot();
    ship = makeShip(); scene.add(ship);
    man = makeTrader('sky'); scene.add(man);
    arriveT = 3;
    G.note('merchant');
    sfx.arrive(); G.banner('A merchant ship is landing!', `Rare goods for 4 minutes. Walk up to the merchant and ${G.touch ? 'tap Use' : 'right click'}.`);
  }
  function leave() { if (ship) scene.remove(ship); if (man) scene.remove(man); ship = man = null; at = null; if (!document.getElementById('merchantPanel').classList.contains('hide')) G.closePanels(); }
  function update(dt) {
    t += dt;
    if (!G.state.won) return;
    const m = merchantNow();
    if (m.here && !ship && visitShown !== m.visit) { visitShown = m.visit; land(); }
    if (!m.here && ship) { leave(); G.toast('The merchant ship has flown on. It comes back every 25 minutes.'); }
    if (ship) {
      arriveT = Math.max(0, arriveT - dt);
      ship.position.set(at.x, at.y + arriveT * arriveT * 5, at.z);
      if (arriveT > 0) for (let k = 0; k < 3; k++) G.flames.emit(at.x + (Math.random() - 0.5) * 2, at.y + arriveT * arriveT * 5 + 1, at.z - 4.6, 0, -4, -2, 0.5);
      man.position.set(at.x + 1.2, at.y, at.z + 7.5);
      man.rotation.y = Math.atan2(G.player.pos.x - man.position.x, G.player.pos.z - man.position.z);
      animate(man, t, 0);
    }
  }
  const near = () => man && Math.hypot(man.position.x - G.player.pos.x, man.position.z - G.player.pos.z) < 3.5;
  function use() { if (!near()) return false; G.openPanel('merchantPanel'); render(); return true; }
  function render() {
    const m = merchantNow(), st = stockFor(m.visit);
    profile.merch = profile.merch && profile.merch.visit === m.visit ? profile.merch : { visit: m.visit, bought: {} };
    $('merSub').textContent = `Leaving in ${clock(m.leavesIn)}. Today they pay double for ${ITEMS[st.wants].name}. You have ${profile.coins} coins.`;
    const L = $('merList'); L.innerHTML = '';
    const row = (html, btn, fn, dis) => { const r = document.createElement('div'); r.className = 'quest'; r.innerHTML = `<div>${html}</div><div></div>`; const b = document.createElement('button'); b.textContent = btn; b.disabled = dis; b.onclick = () => { fn(); render(); }; r.appendChild(b); L.appendChild(r); };
    st.items.forEach((s, i) => {
      const sold = profile.merch.bought[i];
      row(`<img src="${G.icon(s.item)}" style="width:24px;vertical-align:middle;image-rendering:pixelated" alt=""> ${s.n} ${ITEMS[s.item].name} <small class="sub">${s.coins} coins</small>`, sold ? 'Sold' : 'Buy', () => {
        if (profile.coins < s.coins || profile.merch.bought[i]) return;
        profile.coins -= s.coins; profile.merch.bought[i] = true; G.give(s.item, s.n, true); saveProfile(); G.writeSave(); sfx.coin(); G.toast(`Bought ${s.n} ${ITEMS[s.item].name}!`); G.track('trade');
      }, sold || profile.coins < s.coins);
    });
    const w = st.wants, n = G.has(w), each = PAY[w] * 2;
    row(`Sell all your ${ITEMS[w].name} <small class="sub">${each} coins each (double price) · you have ${n}</small>`, 'Sell', () => {
      const k = G.has(w); if (!k) return; G.take(w, k); profile.coins += k * each; saveProfile(); G.writeSave(); sfx.coin(); G.toast(`+${k * each} coins`); G.track('sell', k);
    }, !n);
  }
  function hint() { return near() ? `Merchant · ${G.touch ? 'tap Use' : 'right click'} to trade` : null; }
  function status() {
    if (!G.state.won) return '';
    const m = merchantNow();
    return m.here ? `Merchant ship here: ${clock(m.leavesIn)}` : `Next merchant ship in ${clock(m.nextIn)}`;
  }
  function reset() { leave(); visitShown = -1; }
  return { update, use, render, hint, status, reset, get here() { return !!ship; }, get man() { return man; } };
}
