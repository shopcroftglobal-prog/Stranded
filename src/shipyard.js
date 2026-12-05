// The ship builder: design your own ship from parts on two decks. What you build changes
// how it flies: engines push, everything has weight, wings help, fuel tanks carry more fuel,
// cargo holds give you storage that travels with you to every world.
// Fast ships use fewer fuel cells per trip. Your design is the ship that takes off.
import * as THREE from 'three';
import { B, ITEMS } from './blocks.js';
import { profile, saveProfile } from './profile.js';

export const GW = 9, GL = 13, DECKS = 2;
export const PARTS = {
  hull: { name: 'Hull', block: () => B.SHIP, icon: 'metal', weight: 1, cost: { sheet: 1 } },
  engine: { name: 'Engine', block: () => B.ENGINE_ON, icon: 'engine', weight: 2, thrust: 6, cost: { sheet: 2, crystal: 1 } },
  window: { name: 'Cockpit window', block: () => B.GLASS_ON, icon: 'window', weight: 1, cost: { crystal: 1 } },
  cargo: { name: 'Cargo hold', block: () => B.BOX, icon: 'box', weight: 2, cost: { sheet: 1, rock: 2 } },
  tank: { name: 'Fuel tank', block: () => B.TANK, icon: 'fueltank', weight: 2, cost: { sheet: 2, ice: 2 } },
  wing: { name: 'Wing', block: () => B.SHIPDARK, icon: 'sheet', weight: 0.5, lift: 1, cost: { sheet: 1 } },
  light: { name: 'Light', block: () => B.LAMP, icon: 'lamp', weight: 0.2, cost: { crystal: 1 } },
};
// a starter design to change
function starter() {
  const c = {};
  const put = (x, z, d, p) => (c[`${x},${z},${d}`] = p);
  for (let z = 3; z <= 9; z++) for (let x = 3; x <= 5; x++) put(x, z, 0, 'hull');
  put(4, 2, 0, 'window'); put(3, 2, 0, 'hull'); put(5, 2, 0, 'hull'); put(4, 3, 1, 'window');
  for (let z = 4; z <= 8; z++) put(4, z, 1, 'hull');
  put(3, 10, 0, 'engine'); put(5, 10, 0, 'engine'); put(4, 10, 0, 'hull');
  put(2, 6, 0, 'wing'); put(1, 6, 0, 'wing'); put(6, 6, 0, 'wing'); put(7, 6, 0, 'wing');
  put(3, 6, 1, 'cargo'); put(5, 6, 1, 'tank'); put(4, 9, 1, 'light');
  return c;
}
export function statsOf(cells) {
  const n = {}; let weight = 0, thrust = 0, lift = 0;
  for (const p of Object.values(cells)) { n[p] = (n[p] || 0) + 1; const P = PARTS[p]; weight += P.weight; thrust += P.thrust || 0; lift += P.lift || 0; }
  const speed = weight ? Math.round((thrust / weight) * 10 + Math.min(4, lift) * 0.5) : 0;      // 0 .. ~15
  const errors = [];
  if (!n.window) errors.push('Add a Cockpit window so you can see.');
  if (!n.engine) errors.push('Add at least one Engine.');
  if (Object.keys(cells).length > 70) errors.push('Too big: 70 parts at most.');
  // every part must touch the rest
  const keys = Object.keys(cells);
  if (keys.length) {
    const seen = new Set([keys[0]]), todo = [keys[0]];
    while (todo.length) {
      const [x, z, d] = todo.pop().split(',').map(Number);
      for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const k = `${x + a},${z + b},${d + c}`;
        if (cells[k] && !seen.has(k)) { seen.add(k); todo.push(k); }
      }
    }
    if (seen.size < keys.length) errors.push('Some parts float on their own. Every part must touch another.');
  }
  return {
    n, weight: Math.round(weight * 10) / 10, speed, stars: Math.max(1, Math.min(5, Math.round(speed / 3))),
    fuelSave: speed >= 12 ? 2 : speed >= 7 ? 1 : 0, cargo: (n.cargo || 0) * 4, tankBonus: Math.min(3, n.tank || 0), errors,
  };
}
const costOf = (cells) => { const c = {}; for (const p of Object.values(cells)) for (const [k, v] of Object.entries(PARTS[p].cost)) c[k] = (c[k] || 0) + v; return c; };

export function designBlocks(cells, ox, oy, oz) {
  // the ship's nose points to -x like the crashed one: grid z -> world x, grid x -> world z
  const m = new Map();
  for (const [k, p] of Object.entries(cells)) { const [x, z, d] = k.split(',').map(Number); m.set(`${ox + z - 6},${oy + d},${oz + x - 4}`, PARTS[p].block()); }
  return m;
}

export function createShipyard(G) {
  const D = () => profile.shipDesign || (profile.shipDesign = { cells: starter(), built: null, paid: {} });
  let tool = 'hull', deck = 0, prev = null;
  const cargo = () => profile.cargo || (profile.cargo = {});

  function build() {
    const d = D(), st = statsOf(d.cells);
    if (st.errors.length) return false;
    const need = owed();
    for (const [k, n] of Object.entries(need)) if (G.has(k) < n) return false;
    for (const [k, n] of Object.entries(need)) G.take(k, n);
    d.old = d.built ? d.built.cells : null;
    d.paid = costOf(d.cells);
    d.built = { cells: JSON.parse(JSON.stringify(d.cells)), speed: st.speed, fuelSave: st.fuelSave, cargo: st.cargo, tankBonus: st.tankBonus, stars: st.stars };
    saveProfile(); G.refreshShip(); G.writeSave();
    G.sfx.win(); G.banner('Your ship is built!', `Speed ${'★'.repeat(st.stars)}${st.fuelSave ? `, uses ${st.fuelSave} fewer fuel cell${st.fuelSave > 1 ? 's' : ''} per trip` : ''}${st.cargo ? `, cargo hold for ${st.cargo} kinds of things` : ''}. It is the ship that takes off now.`);
    G.track('shipbuild');
    return true;
  }
  // only pay for parts you did not pay for before
  function owed() {
    const all = costOf(D().cells), paid = D().paid || {}, out = {};
    for (const [k, n] of Object.entries(all)) if (n > (paid[k] || 0)) out[k] = n - (paid[k] || 0);
    return out;
  }
  // one small 3D view that spins your design (kept and moved into the page each time it is drawn)
  let canvas = null;
  function preview(slot) {
    if (!canvas) { canvas = document.createElement('canvas'); canvas.width = 260; canvas.height = 170; canvas.id = 'yPrev'; }
    slot.replaceWith(canvas);
    if (!prev) {
      const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true });
      const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x443322, 1.4)); const dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(3, 5, 2); sc.add(dl);
      const cam = new THREE.PerspectiveCamera(40, canvas.width / canvas.height, 0.1, 100);
      prev = { r, sc, cam, mesh: null, t: 0.7 };
      prev.draw = () => { if (prev.mesh) prev.mesh.rotation.y = prev.t; prev.r.render(prev.sc, prev.cam); };
      prev.spin = () => { if (!canvas.isConnected || canvas.offsetParent === null) { prev.on = false; return; } prev.t += 0.01; prev.draw(); requestAnimationFrame(prev.spin); };
    }
    if (prev.mesh) { prev.sc.remove(prev.mesh); prev.mesh.children[0].geometry.dispose(); prev.mesh = null; }
    const blocks = designBlocks(D().cells, 0, 0, 0);
    let size = 8;
    if (blocks.size) {
      const geo = G.meshBlocks(blocks);
      prev.mesh = new THREE.Group(); const m = new THREE.Mesh(geo.geo, G.mat); m.position.set(-geo.cx, -geo.cy, -geo.cz); prev.mesh.add(m); prev.sc.add(prev.mesh);
      size = Math.max(geo.cx, geo.cz) * 2;
    }
    prev.cam.position.set(size * 0.75, size * 0.6, size * 0.75); prev.cam.lookAt(0, 0, 0);
    prev.draw();
    if (!prev.on) { prev.on = true; requestAnimationFrame(prev.spin); }
  }
  function render(sum, L) {
    const d = D(), st = statsOf(d.cells), need = owed(), near = G.inStation() || Math.hypot(G.player.pos.x - G.shipCenter.x, G.player.pos.z - G.shipCenter.z) < 11;
    sum.textContent = `Design your own ship on two decks. Engines push, everything has weight, wings help a little. Fast ships use fewer fuel cells. Fuel tanks let you carry more fuel, and cargo holds give you storage that goes with you to every world.`;
    const box = document.createElement('div'); box.className = 'full yard';
    const parts = Object.entries(PARTS).map(([k, p]) => `<button class="ptool ${tool === k ? 'on' : ''}" data-t="${k}" title="${p.name}"><img src="${G.icon(p.icon)}" alt=""><span>${p.name}</span></button>`).join('') + `<button class="ptool ${tool === 'erase' ? 'on' : ''}" data-t="erase"><span style="font-size:18px">✖</span><span>Remove</span></button>`;
    let grid = '';
    for (let z = 0; z < GL; z++) for (let x = 0; x < GW; x++) {
      const p = d.cells[`${x},${z},${deck}`], below = deck ? d.cells[`${x},${z},0`] : null;
      grid += `<button class="ycell ${p ? 'full' : ''} ${below && !p ? 'below' : ''}" data-x="${x}" data-z="${z}">${p ? `<img src="${G.icon(PARTS[p].icon)}" alt="">` : ''}</button>`;
    }
    box.innerHTML = `<div class="ytools">${parts}</div>
      <div class="ymain"><div><div class="ydecks"><button data-d="0" class="${deck === 0 ? 'on' : ''}">Lower deck</button><button data-d="1" class="${deck === 1 ? 'on' : ''}">Upper deck</button></div>
      <div class="ygrid" style="grid-template-columns:repeat(${GW},1fr)">${grid}</div><p class="sub" style="margin:4px 0">Nose at the top, engines at the bottom.</p></div>
      <div class="ystats"><div id="yPrevSlot"></div>
      <p>Speed: <b>${'★'.repeat(st.stars)}${'☆'.repeat(5 - st.stars)}</b> (${st.speed})<br>Weight: ${st.weight}<br>Fuel saved per trip: ${st.fuelSave}<br>Extra fuel tank room: ${st.tankBonus}<br>Cargo hold: ${st.cargo} kinds of things</p>
      ${st.errors.map(e => `<p class="need">${e}</p>`).join('')}
      <p class="sub">${Object.keys(need).length ? 'To build: ' + Object.entries(need).map(([k, n]) => `<span class="${G.has(k) >= n ? '' : 'need'}">${n} ${ITEMS[k].name}</span>`).join(', ') : d.built ? 'Nothing new to pay for.' : ''}</p>
      <button id="yBuild" ${st.errors.length || Object.entries(need).some(([k, n]) => G.has(k) < n) ? 'disabled' : ''}>${d.built ? 'Rebuild with changes' : 'Build this ship'}</button> <button id="yReset" class="ghost">Start from the starter ship</button></div></div>`;
    L.appendChild(box);
    box.querySelectorAll('.ptool').forEach(b => b.onclick = () => { tool = b.dataset.t; G.renderBook(); });
    box.querySelectorAll('.ydecks button').forEach(b => b.onclick = () => { deck = +b.dataset.d; G.renderBook(); });
    box.querySelectorAll('.ycell').forEach(b => b.onclick = () => { const k = `${b.dataset.x},${b.dataset.z},${deck}`; if (tool === 'erase') delete d.cells[k]; else d.cells[k] = tool; saveProfile(); G.renderBook(); });
    box.querySelector('#yBuild').onclick = () => { build(); G.renderBook(); };
    box.querySelector('#yReset').onclick = () => { d.cells = starter(); saveProfile(); G.renderBook(); };
    try { preview(box.querySelector('#yPrevSlot')); } catch (e) { console.warn(e); }
    // cargo hold
    const cap = d.built ? d.built.cargo : 0;
    const cg = document.createElement('div'); cg.className = 'full';
    const inHold = Object.entries(cargo()).filter(([, n]) => n > 0);
    cg.innerHTML = `<h3 class="jobHead">Cargo hold · ${inHold.length} of ${cap} kinds${cap ? (near ? '' : ' · walk up to your ship to use it') : ' · add Cargo holds to your ship and build it'}</h3>`;
    const list = document.createElement('div'); list.className = 'inv';
    for (const [k, n] of inHold) { const b = document.createElement('button'); b.className = 'tcell'; b.title = 'Take'; b.innerHTML = `<img src="${G.icon(k)}" alt=""><small>${n} ${ITEMS[k].name}</small>`; b.disabled = !near; b.onclick = () => { G.give(k, n, true); delete cargo()[k]; saveProfile(); G.writeSave(); G.renderBook(); }; list.appendChild(b); }
    cg.appendChild(list);
    if (cap && near) {
      const put = document.createElement('div'); put.className = 'inv';
      put.innerHTML = '<p class="sub" style="grid-column:1/-1">Put in from your bag (whole stack):</p>';
      for (const k of G.bagItems()) {
        if (ITEMS[k].tool || ITEMS[k].part) continue;
        const full = inHold.length >= cap && !cargo()[k];
        const b = document.createElement('button'); b.className = 'tcell'; b.disabled = full; b.innerHTML = `<img src="${G.icon(k)}" alt=""><small>${G.has(k)} ${ITEMS[k].name}</small>`;
        b.onclick = () => { const n = G.has(k); G.take(k, n); cargo()[k] = (cargo()[k] || 0) + n; saveProfile(); G.writeSave(); G.renderBook(); };
        put.appendChild(b);
      }
      cg.appendChild(put);
    }
    L.appendChild(cg);
  }
  return { render, build, owed, D, cargo, flying: () => (D().built ? D().built.cells : null) };
}
