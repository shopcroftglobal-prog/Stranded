// Baby dragons. Beating a world's dragon gives you its egg the first time (and sometimes again
// after that). Put an egg in the nest and it hatches after 10 minutes of play. Baby dragons
// fly along with you and puff little flames at creatures. Collect all nine.
import { aliasable, baseOf } from './planets.js';
import * as THREE from 'three';
import { ITEMS } from './blocks.js';
import { makeDragon, animate } from './characters.js';
import { profile, saveProfile, WORLD_ORDER } from './profile.js';

export const HATCH_SECS = 600;
export const BABY_NAMES = { mars: 'Dusty', moon: 'Pebble', europa: 'Frost', proxima: 'Ember', trappist1e: 'Splash', lhs1140b: 'Boulder', glass: 'Sparkle', tide: 'Ripple', ring: 'Goldie' };
aliasable(BABY_NAMES);
const EGG = (w) => 'egg_' + baseOf(w);

export function createHatchery(G, adv) {
  const { scene, sfx } = G;
  let baby = null, babyFor = null, t = 0, fireCD = 2;
  const pos = new THREE.Vector3();
  const D = () => profile.dragons || (profile.dragons = { nest: null, babies: {}, out: null, eggs: {} });

  function onDragon(world) {
    const d = D();
    const first = !d.eggs[world];
    if (first || Math.random() < 0.35) {
      d.eggs[world] = (d.eggs[world] || 0) + 1; saveProfile();
      G.give(EGG(world), 1, true);
      setTimeout(() => G.banner('A dragon egg!', `You found a ${ITEMS[EGG(world)].name}. Put it in the nest (book, Dragons page) and it hatches in 10 minutes.`), 2500);
    }
  }
  function nest(world) {
    const d = D();
    if (d.nest || G.has(EGG(world)) < 1) return false;
    G.take(EGG(world), 1);
    d.nest = { world, left: HATCH_SECS }; saveProfile(); G.writeSave();
    G.toast('The egg is warm in the nest. It hatches after 10 minutes of play.');
    return true;
  }
  function hatch() {
    const d = D(), w = d.nest.world;
    d.babies[w] = { name: BABY_NAMES[w] || 'Baby', at: Date.now() };
    d.nest = null; d.out = w; saveProfile();
    sfx.hatch(); setTimeout(() => sfx.win(), 700); G.banner(`${BABY_NAMES[w]} hatched!`, `A baby ${ITEMS[EGG(w)].name.replace(' egg', '')} is flying with you. Pick who comes along on the Dragons page.`);
    G.track('hatch'); G.note('baby');
  }
  function choose(w) { D().out = w; saveProfile(); }
  function update(dt) {
    t += dt;
    const d = D();
    if (d.nest && G.active()) { d.nest.left -= dt; if (d.nest.left <= 0) hatch(); }
    if (!d.out || !d.babies[d.out] || !G.look) { if (baby) { scene.remove(baby); baby = null; } return; }
    if (!baby || babyFor !== d.out) {
      if (baby) scene.remove(baby);
      baby = makeDragon(d.out); baby.scale.setScalar(0.26); babyFor = d.out; scene.add(baby);
      pos.set(G.player.pos.x, G.player.pos.y + 2, G.player.pos.z);
    }
    const yaw = G.player.yaw, p = G.player.pos;
    const want = new THREE.Vector3(p.x - Math.cos(yaw) * 1.3 + Math.sin(yaw) * 0.8, p.y + 2.1 + Math.sin(t * 2) * 0.2, p.z + Math.sin(yaw) * 1.3 + Math.cos(yaw) * 0.8);
    pos.lerp(want, Math.min(1, dt * 2.2));
    baby.position.copy(pos); baby.rotation.y = yaw + Math.PI;
    animate(baby, t * 2, 0.5);
    // a little flame at the nearest creature
    fireCD -= dt;
    if (fireCD <= 0 && G.active()) {
      let best = null, bd = 9;
      for (const e of adv.enemies) { if (e.hidden > 0) continue; const dd = e.pos.distanceTo(pos); if (dd < bd) { bd = dd; best = e; } }
      if (best) {
        fireCD = 2.6;
        const n = Object.keys(d.babies).length, to = best.pos.clone().setY(best.pos.y + 0.6).sub(pos).normalize();
        for (let k = 0; k < 14; k++) G.flames.emit(pos.x, pos.y, pos.z, to.x * (6 + Math.random() * 4) + (Math.random() - 0.5), to.y * 8, to.z * (6 + Math.random() * 4) + (Math.random() - 0.5), 0.4);
        adv.strike(best, 3 + n, pos); sfx.shoot();
      } else fireCD = 0.5;
    }
  }
  function render(sum, L) {
    const d = D();
    const n = Object.keys(d.babies).length;
    sum.textContent = `Beat a world's dragon to get its egg. Put an egg in the nest and it hatches after 10 minutes of play. Baby dragons fly with you and puff flames at creatures (stronger the more you have). You have ${n} of 9.`;
    const row = (html, btn, fn, dis) => { const r = document.createElement('div'); r.className = 'quest'; r.innerHTML = `<div>${html}</div><div></div>`; if (btn) { const b = document.createElement('button'); b.textContent = btn; b.disabled = !!dis; b.onclick = () => { fn(); G.renderBook(); }; r.appendChild(b); } L.appendChild(r); };
    if (d.nest) { const m = Math.ceil(d.nest.left / 60); row(`<b>In the nest:</b> ${ITEMS[EGG(d.nest.world)].name} · hatches in about ${m} minute${m === 1 ? '' : 's'} of play`); }
    for (const w of WORLD_ORDER) {
      const b = d.babies[w], eggs = G.has(EGG(w));
      const ic = `<img src="${G.icon(EGG(w))}" style="width:24px;vertical-align:middle;image-rendering:pixelated" alt="">`;
      if (b) row(`${ic} <b>${b.name}</b> <small class="sub">baby ${ITEMS[EGG(w)].name.replace(' egg', '').toLowerCase()}${eggs ? ` · ${eggs} more egg${eggs > 1 ? 's' : ''} (the merchant or the Trader will want them)` : ''}</small>`, d.out === w ? 'With you' : 'Take along', () => choose(w), d.out === w);
      else if (eggs) row(`${ic} ${ITEMS[EGG(w)].name} <small class="sub">ready to hatch</small>`, 'Put in nest', () => nest(w), !!d.nest);
      else row(`<span style="opacity:.5">${ic} ??? <small class="sub">beat the dragon on that world</small></span>`);
    }
    if (d.out) row('Send your baby dragon home for now', 'Send home', () => choose(null));
  }
  return { update, onDragon, nest, hatch, render, choose, get baby() { return baby; } };
}
