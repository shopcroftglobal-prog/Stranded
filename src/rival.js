// Dash, the rival pilot. Every so often Dash lands, points at a lost cargo pod that has
// fallen somewhere near, and races you to it. Get there first for the prize. Dash talks a lot.
import * as THREE from 'three';
import { makePilot, animate } from './characters.js';
import { profile, saveProfile } from './profile.js';

const START = [
  "Hey, slowpoke! A cargo pod just fell over there. Bet I get it first!",
  "Ha! There's a cargo pod out there and it's got my name on it!",
  "You again? Race you to that cargo pod. Loser polishes the winner's ship!",
  "Nice little base. Shame you'll be too busy losing this race to enjoy it!",
];
const DASH_WINS = ["Too slow! Better luck next time!", "Mine! Maybe try running next time?", "Easy! Did you stop to look at the rocks?"];
const YOU_WIN = ["What?! You cheated... somehow. Fine, keep it.", "Lucky! Next time I'm taking the shortcut.", "Hmph. My boots were untied. Rematch soon!"];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function createRival(G, adv) {
  const { scene, sfx } = G;
  let dash = null, pod = null, race = null, t = 0, nextT = 240 + Math.random() * 120, sayEl = null;
  const W = () => G.look.planet.id;
  const R = () => profile.rival || (profile.rival = { won: 0, lost: 0 });

  function bubble(text) {
    if (!sayEl) { sayEl = document.createElement('div'); sayEl.id = 'dashSay'; sayEl.className = 'panel hide'; document.getElementById('hud').appendChild(sayEl); }
    sayEl.innerHTML = `<b>Dash:</b> ${text}`; sayEl.classList.remove('hide');
    clearTimeout(bubble.t); bubble.t = setTimeout(() => sayEl.classList.add('hide'), 5500);
  }
  function makePod() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.6), new THREE.MeshLambertMaterial({ color: 0xd8d4cc }));
    body.position.y = 0.5; body.rotation.z = 0.2; body.castShadow = true; g.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.25, 1.64), new THREE.MeshLambertMaterial({ color: 0xe08a2c, emissive: 0x7a3a10 }));
    band.position.y = 0.5; band.rotation.z = 0.2; g.add(band);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.4, 40, 0.4), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.35, depthWrite: false }));
    beam.position.y = 20; g.add(beam);
    const l = new THREE.PointLight(0xffb040, 5, 12, 1.5); l.position.y = 1.5; g.add(l);
    return g;
  }
  function start() {
    if (race || !G.state.won || adv.wave) return false;
    const p = G.player.pos;
    const a = Math.random() * Math.PI * 2, r = 45 + Math.random() * 20;
    const px = p.x + Math.cos(a) * r, pz = p.z + Math.sin(a) * r;
    const py = adv.surface(px, pz);
    // Dash starts a little to the side of you, the same distance away
    const sa = a + (Math.random() < 0.5 ? 1 : -1) * 1.3;
    const dx = px - Math.cos(sa) * r * 0.95, dz = pz - Math.sin(sa) * r * 0.95;
    dash = makePilot('racing'); scene.add(dash);
    pod = makePod(); pod.position.set(px, py, pz); scene.add(pod);
    race = { px, py, pz, x: dx, z: dz, y: adv.surface(dx, dz), speed: 5.2 + R().won * 0.15 };
    bubble(pick(START)); sfx.wave();
    G.toast('Race Dash to the cargo pod! Follow the gold light.');
    G.note('rival');
    return true;
  }
  function end(youWon) {
    const r = R();
    if (youWon) {
      r.won++;
      const coins = 60 + 10 * Math.min(10, r.won);
      profile.coins += coins; G.give('gem', 1, true); if (Math.random() < 0.35) G.give('crate', 1, true); else G.give('gold', 2, true);
      sfx.win(); G.banner('You beat Dash to the cargo pod!', `+${coins} coins and the pod's cargo. Wins against Dash: ${r.won}.`); bubble(pick(YOU_WIN));
      G.track('rival');
    } else { r.lost++; sfx.deny(); bubble(pick(DASH_WINS)); G.toast('Dash got the cargo pod first.'); }
    saveProfile(); G.writeSave();
    if (pod) scene.remove(pod); pod = null;
    race.over = 4;
  }
  function update(dt) {
    t += dt;
    if (!G.active() || G.calm()) return;
    if (!race) { nextT -= dt; if (nextT <= 0) { nextT = 420 + Math.random() * 240; start(); } return; }
    const p = G.player.pos;
    if (race.over != null) {
      race.over -= dt;
      dash.position.y += dt * 3; dash.rotation.y += dt * 4;
      if (race.over <= 0) { scene.remove(dash); dash = null; race = null; }
      return;
    }
    // Dash runs straight for the pod over the ground
    const to = new THREE.Vector3(race.px - race.x, 0, race.pz - race.z), d = to.length();
    if (d > 0.01) to.divideScalar(d);
    const step = Math.min(d, race.speed * dt);
    race.x += to.x * step; race.z += to.z * step;
    const g = adv.surface(race.x, race.z); race.y += (g - race.y) * Math.min(1, dt * 8);
    dash.position.set(race.x, race.y, race.z); dash.rotation.y = Math.atan2(to.x, to.z);
    animate(dash, t * 1.6, 1);
    pod.rotation.y += dt;
    if (Math.hypot(p.x - race.px, p.z - race.pz) < 2 && Math.abs(p.y - race.py) < 4) end(true);
    else if (d < 1.2) end(false);
    else if (Math.hypot(p.x - race.px, p.z - race.pz) > 140) { scene.remove(pod); pod = null; race.over = 1; bubble('Giving up? Ha!'); }
  }
  function status() {
    if (!race || race.over != null) return '';
    const p = G.player.pos;
    return `Cargo race: you ${Math.round(Math.hypot(p.x - race.px, p.z - race.pz))} m · Dash ${Math.round(Math.hypot(race.x - race.px, race.z - race.pz))} m`;
  }
  function reset() { if (dash) scene.remove(dash); if (pod) scene.remove(pod); dash = pod = race = null; }
  return { update, start, status, reset, get race() { return race; }, bubble };
}
