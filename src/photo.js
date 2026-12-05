// Photo mode (P): the game holds still, the screen is cleared, and you can swing the camera
// around your pilot, pick a look and a frame, and save the picture.
import * as THREE from 'three';
import { profile, saveProfile } from './profile.js';

export const LOOKS = {
  plain: { name: 'Plain', css: 'none' },
  warm: { name: 'Warm', css: 'sepia(0.3) saturate(1.35) brightness(1.04)' },
  cool: { name: 'Cool', css: 'saturate(0.9) hue-rotate(12deg) brightness(1.05) contrast(1.05)' },
  grey: { name: 'Black and white', css: 'grayscale(1) contrast(1.2)' },
  bright: { name: 'Bright', css: 'saturate(1.6) contrast(1.1)' },
  old: { name: 'Old photo', css: 'sepia(0.85) contrast(0.95) brightness(0.98)' },
};
export const FRAMES = { none: 'No frame', card: 'Photo card', film: 'Film strip' };

export function createPhoto(G) {
  let on = false, look = 'plain', frame = 'card', yaw = 0, pitch = 0.25, dist = 5, want = false, busy = false;
  let drag = null, bar = null, flash = null;
  const keys = new Set();
  function ui() {
    if (bar) return;
    bar = document.createElement('div'); bar.id = 'photoBar';
    bar.innerHTML = `<div class="pRow"><b>Photo mode</b><span class="sub" id="pHelp"></span></div>
      <div class="pRow" id="pLooks"></div><div class="pRow" id="pFrames"></div>
      <div class="pRow"><button id="pSnap" class="big">📷 Take photo</button><button id="pClose" class="ghost">Done</button></div>`;
    document.body.appendChild(bar);
    flash = document.createElement('div'); flash.id = 'photoFlash'; document.body.appendChild(flash);
    bar.querySelector('#pSnap').onclick = (e) => { e.stopPropagation(); want = true; };
    bar.querySelector('#pClose').onclick = (e) => { e.stopPropagation(); toggle(false); };
    const cv = G.canvas;
    const down = (x, y) => { if (on) drag = { x, y }; };
    const move = (x, y) => { if (!on || !drag) return; yaw -= (x - drag.x) * 0.008; pitch = Math.max(-0.6, Math.min(1.3, pitch + (y - drag.y) * 0.006)); drag = { x, y }; };
    cv.addEventListener('mousedown', (e) => down(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => move(e.clientX, e.clientY));
    window.addEventListener('mouseup', () => { drag = null; });
    cv.addEventListener('touchstart', (e) => { if (on && e.touches[0]) down(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    cv.addEventListener('touchmove', (e) => { if (on && e.touches[0]) move(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    cv.addEventListener('touchend', () => { drag = null; });
    cv.addEventListener('wheel', (e) => { if (!on) return; dist = Math.max(1.8, Math.min(16, dist * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: true });
    window.addEventListener('keydown', (e) => { if (on) keys.add(e.code); });
    window.addEventListener('keyup', (e) => keys.delete(e.code));
  }
  function draw() {
    if (!bar) return;
    bar.querySelector('#pHelp').textContent = G.touch ? ' Drag to look around · pinch buttons below' : ' Drag or arrow keys to swing around · wheel or +/- to zoom · Space to take a photo';
    bar.querySelector('#pLooks').innerHTML = Object.entries(LOOKS).map(([k, v]) => `<button data-l="${k}" class="${k === look ? 'on' : ''}">${v.name}</button>`).join('');
    bar.querySelector('#pFrames').innerHTML = Object.entries(FRAMES).map(([k, v]) => `<button data-f="${k}" class="${k === frame ? 'on' : ''}">${v}</button>`).join('') + (G.touch ? '<button data-z="in">Zoom in</button><button data-z="out">Zoom out</button>' : '');
    bar.querySelectorAll('[data-l]').forEach(b => b.onclick = (e) => { e.stopPropagation(); look = b.dataset.l; G.canvas.style.filter = LOOKS[look].css; draw(); });
    bar.querySelectorAll('[data-f]').forEach(b => b.onclick = (e) => { e.stopPropagation(); frame = b.dataset.f; draw(); });
    bar.querySelectorAll('[data-z]').forEach(b => b.onclick = (e) => { e.stopPropagation(); dist = Math.max(1.8, Math.min(16, dist * (b.dataset.z === 'in' ? 0.8 : 1.25))); });
  }
  function toggle(v = !on) {
    if (v === on) return;
    if (v && !G.canPhoto()) return;
    ui(); on = v;
    document.body.classList.toggle('photo', on);
    G.canvas.style.filter = on ? LOOKS[look].css : '';
    if (on) { yaw = G.player.yaw + Math.PI; pitch = 0.25; dist = 5; draw(); if (document.pointerLockElement) document.exitPointerLock(); G.showPilot(true); }
    else G.showPilot(false);
  }
  // put the camera somewhere nice around the pilot (called every frame while on)
  function camera(cam, dt) {
    if (keys.has('ArrowLeft') || keys.has('KeyA')) yaw += dt * 1.4;
    if (keys.has('ArrowRight') || keys.has('KeyD')) yaw -= dt * 1.4;
    if (keys.has('ArrowUp') || keys.has('KeyW')) pitch = Math.min(1.3, pitch + dt);
    if (keys.has('ArrowDown') || keys.has('KeyS')) pitch = Math.max(-0.6, pitch - dt);
    if (keys.has('Equal') || keys.has('NumpadAdd')) dist = Math.max(1.8, dist * (1 - dt));
    if (keys.has('Minus') || keys.has('NumpadSubtract')) dist = Math.min(16, dist * (1 + dt));
    const p = G.player.pos, c = new THREE.Vector3(p.x, p.y + 1.2, p.z);
    let d = dist;
    // don't go inside walls: pull in until the view is clear
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const hit = G.world.raycast(c, dir, d);
    if (hit && hit.t < d) d = Math.max(0.8, hit.t - 0.3);
    cam.position.copy(c).addScaledVector(dir, d);
    cam.lookAt(c);
    cam.updateMatrixWorld();
  }
  // after the picture is drawn: grab it, add the look and the frame, and save it
  function capture(canvas) {
    if (!want || busy) return;
    want = false; busy = true;
    const W = canvas.width, H = canvas.height;
    const pad = frame === 'card' ? Math.round(W * 0.03) : 0, foot = frame === 'card' ? Math.round(H * 0.11) : 0, bars = frame === 'film' ? Math.round(H * 0.09) : 0;
    const out = document.createElement('canvas'); out.width = W + pad * 2; out.height = H + pad * 2 + foot + bars * 2;
    const x = out.getContext('2d');
    x.fillStyle = frame === 'card' ? '#f4efe4' : '#111'; x.fillRect(0, 0, out.width, out.height);
    x.filter = LOOKS[look].css; x.drawImage(canvas, pad, pad + bars); x.filter = 'none';
    const place = G.placeName(), date = new Date().toLocaleDateString();
    if (frame === 'card') {
      x.fillStyle = '#3a2a20'; x.font = `${Math.round(foot * 0.34)}px "Press Start 2P", monospace, sans-serif`; x.textBaseline = 'middle';
      x.fillText(`Stranded · ${place}`, pad, H + pad + foot * 0.5);
      x.textAlign = 'right'; x.font = `${Math.round(foot * 0.24)}px monospace`; x.fillText(date, W + pad, H + pad + foot * 0.5);
    }
    if (frame === 'film') {
      x.fillStyle = '#e8e0c8';
      for (let i = 0; i < W; i += Math.round(bars * 0.9)) { x.fillRect(i + bars * 0.2, bars * 0.3, bars * 0.45, bars * 0.4); x.fillRect(i + bars * 0.2, H + bars + bars * 0.3, bars * 0.45, bars * 0.4); }
      x.fillStyle = '#ffb060'; x.font = `${Math.round(bars * 0.32)}px monospace`; x.textAlign = 'right'; x.textBaseline = 'bottom'; x.fillText(`${place} · ${date}`, W - 10, H + bars - 8);
    }
    if (flash) { flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); }
    G.sfx.shutter();
    const name = `stranded-${place.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now() % 1e8}.png`;
    out.toBlob(async (blob) => {
      busy = false;
      if (!blob) return;
      profile.photos = (profile.photos || 0) + 1; saveProfile();
      G.onPhoto && G.onPhoto();
      lastPhoto = { blob, name, w: out.width, h: out.height };
      let saved = false;
      try {
        const dl = window.claude ? await window.claude.use('downloads') : null;
        if (dl) { await dl.save({ filename: name, data: blob }); saved = true; G.toast('Photo saved!'); }
      } catch (e) { if (e && e.code === 'declined') { G.toast('Photo not saved.'); return; } }
      if (!saved) {
        try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); G.toast('Photo saved to your downloads!'); }
        catch (e) { G.toast('Could not save the photo here.'); }
      }
    }, 'image/png');
  }
  let lastPhoto = null;
  return { toggle, camera, capture, get on() { return on; }, snap: () => { want = true; }, get last() { return lastPhoto; }, key: (code) => { if (!on) return false; if (code === 'Space') { want = true; return true; } if (code === 'Escape' || code === 'KeyP') { toggle(false); return true; } return false; } };
}
