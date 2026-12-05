import * as THREE from 'three';
import * as rigsMod from './rigs.js';
import { createRace } from './race.js';
import { createFriends, PHRASES } from './friends.js';
import { createChat } from './chat.js';
import { TEST_BUILD, send as tmSend, once as tmOnce, visit as tmVisit, tick as tmTick } from './telemetry.js';
import { makeRover, makePilot, animate, SUITS } from './characters.js';
const LOOKS = { suit: { sand: 0, sea: 100, sun: 100, berry: 250, frost: 250, lime: 300, rust: 400, racing: 500,
  night: { gems: 3 }, glowline: { gems: 4 }, lava: { gems: 5 },
  redplanet: { set: 'mars' }, moondust: { set: 'moon' }, icecrystal: { set: 'europa' }, redsun: { set: 'proxima' }, deepsea: { set: 'trappist1e' }, snow: { set: 'lhs1140b' },
  gold: { all: true }, dragon: { dragon: true }, star: { galaxy: true } }, rover: { sun: 0, sea: 150, berry: 150 } };
import { createPets, caughtPets, PET_GIFTS } from './pets.js';
import { createHooks } from './hooks.js';
import { createQuests, dailyQuests, weeklyJobs, weekEndsIn, streakInfo, streakGift, questText, questCoins, BADGES } from './quests.js';
import { createRobot, robotInfo, ROBOT_BUILD, ROBOT_LEVELS, JOBS as ROBOT_JOBS, packCap, packCount, hasRobot } from './robot.js';
import { createCrates, CRATE_COINS } from './crates.js';
import { createMounts } from './mounts.js';
import { createMerchant } from './merchant.js';
import { createRaiders } from './raiders.js';
import { createRival } from './rival.js';
import { createHatchery } from './hatchery.js';
import { createRuins, decorate as decorateRuins } from './ruins.js';
import { createEvents } from './events.js';
import { createSeason, seasonReady, seasonTier } from './season.js';
import { HOME_R, LEVELS, COSY_LIST, comfort, levelOf, atHome, giftReady, claimGift, updateGardens, growTime } from './home.js';
import { World, CS, H, meshChunk, meshVolume } from './world.js';
import { createShipyard, designBlocks } from './shipyard.js';
import { createSocial } from './social.js';
import { createWilds, bootWilds } from './wilds.js';
import { createJuice } from './juice.js';
import { createPhoto } from './photo.js';
import { createBadges, TIER as BADGE_TIER, ICON as BADGE_ICON } from './badges2.js';
import { hash3 } from './noise.js';
import { TREASURES, TREASURE_BY_ID, ALL_COUNT, treasureIcon, createTreasures } from './treasures.js';
import { FAMILY_ITEMS, BUILD_COST, BUILD_RECIPES, recipeFor } from './blocks.js';
import { COLOUR, FAMILIES } from './colours.js';
import { PLANS, planBlocks } from './plans.js';
import { B, BLOCKS, ITEMS, RECIPES, FORGE_RECIPES, PARTS, TOOL_SPEED, nameGround } from './blocks.js';
import { buildAtlas, buildCracks, blockIcon, itemIcon, flatIcon } from './textures.js';
import { Player, EYE, PW, PH, physicsFor } from './player.js';
import { buildSky, Cloud, Bits } from './effects.js';
import { PLANETS, planetById, baseOf, aliasable, gravityWords, tempWords, starWords, distanceWords, jumpWords } from './planets.js';
import { worldParams } from './looks.js';
import { createWater } from './water.js';
import { createSunset, createAurora, createWeather, createPrints, createDaySky, createFarHills, createDustDevils, createClouds, createPlumes, createMotes, createShootingStars } from './fx2.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { shipBlocks, SMOKE_POINTS, DEBRIS, SHIP_BASE } from './ship.js';
import { initAudio, sfx, setVolume, setMusic, setMood, startMusic, restartMusic, soundRecord, soundTime, soundLog, renderSoundLog } from './audio.js';
import { createSounds, matOf } from './sounds.js';
import { createAdventure, MAX_HP, MAX_AIR, LAST_WAVE, STAGES, stageOf, DRAGONS, FINDS, RARE_OF } from './adventure.js';
import { profile, loadProfile, saveProfile, note, wavesOn, waveMode, waveKey, WORLD_ORDER } from './profile.js';
import { createFarm, MAX_FOOD } from './farm.js';
import { createMachines } from './machines.js';
import { createVillages, decorate as decorateVillages, JOBS as VJOBS } from './villages.js';
import { createHerd } from './herd.js';
import { createSigns } from './signs.js';
import { createLandMap } from './landmap.js';
import { createSling } from './sling.js';
import { BREW_RECIPES, FX_NAMES } from './blocks.js';
import { STARS, starOf, fuelFor, canFly, UPGRADES, ENGINE_NAMES, TANK_SIZE, ENGINE_NEED, tankSize } from './starmap.js';
import { ENEMIES, BIG } from './enemies.js';
import { placeRig, removeRig, rigAt, accrue, accrueAll, markSeen, rigSlots, rigCount, rigList, FREE_RIGS, RIG_SLOT_COINS, RIG_MINUTES, RIG_CAP, RIG_TREASURE, FIRST_LUCKY, nextFindIn, adsLeft, adBoost, boostLeft, AD_HOURS } from './rigs.js';
loadProfile();

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
// the public test build ignores every cheat and testing switch in the link
if (TEST_BUILD) for (const k of [...params.keys()]) if (!['touch', 'desktop', 'light'].includes(k)) params.delete(k);
const LAST_KEY = 'stranded-last-world';
// Mars keeps its step 1 save
// Ways to play: Survival (normal), Creative (build freely) and Hardcore (one life). Each has its own save per world.
let mode = 'normal';
try { const m = JSON.parse(localStorage.getItem('stranded-settings-v1') || '{}').mode; if (['normal', 'creative', 'hc'].includes(m)) mode = m; } catch (e) { }
if (new URLSearchParams(location.search).has('creative')) mode = 'creative';
if (new URLSearchParams(location.search).has('hardcore')) mode = 'hc';
const MODE_SUFFIX = { normal: '', creative: '-creative', hc: '-hc' };
const isPlanet = (id) => PLANETS.some(p => p.id === id);
const saveKey = (id, m = mode) => (isPlanet(id) && m !== 'normal' ? `stranded-${id}${MODE_SUFFIX[m]}-v1` : id === 'mars' ? 'stranded-on-mars-v1' : `stranded-${id}-v1`);
const creative = () => mode === 'creative' && !inCamp && !team;
const hardcore = () => mode === 'hc' && !inCamp && !team;
// Difficulty: how hard creatures hit, how fast air and food run down, and what hunger can do
const DIFF = {
  easy: { name: 'Easy', dmg: 0.5, air: 0.6, food: 0.5, starveTo: 10, keep: true, note: 'Creatures hit half as hard, air and food last longer, hunger never knocks you out, and you keep your bag if you fall.' },
  normal: { name: 'Normal', dmg: 1, air: 1, food: 1, starveTo: 1, keep: false, note: 'The usual game.' },
  hard: { name: 'Hard', dmg: 1.5, air: 1.25, food: 1.3, starveTo: 0, keep: false, note: 'Creatures hit harder, air and food run out faster, and hunger can knock you out.' },
};
const diff = () => DIFF[hardcore() ? 'hard' : profile.diff] || DIFF.normal;
let look = null;      // worldParams() of the world you are on
let SAVE_KEY = saveKey('mars');
// Phones and tablets: touch controls and lighter settings
const TOUCH = params.has('touch') || (!params.has('desktop') && !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches));
const LIGHT = TOUCH || params.has('light');
// player settings, kept in this browser
const SETTINGS_KEY = 'stranded-settings-v1';
const settings = Object.assign({ sound: 0.35, music: 0.5, world: 0.7, quality: LIGHT ? 'low' : 'normal', mouse: 1 }, (() => { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch (e) { return {}; } })());
const QUALITY = { low: { r: 3, px: 1 }, normal: { r: LIGHT ? 4 : 6, px: LIGHT ? 1.5 : 2 }, high: { r: LIGHT ? 6 : 8, px: 2 } };
let RENDER_R = Math.max(2, Math.min(10, +params.get('r') || QUALITY[settings.quality].r));
if (TOUCH) document.body.classList.add('touch');
const SHIP_CENTER = new THREE.Vector3(0.5, SHIP_BASE + 2, 0.5);

// ---------------- renderer and scene ----------------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: params.has('shot') });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY[settings.quality].px));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = !LIGHT;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
// glow: bright things (crystals, lamps, the sun, lava) softly shine. Off on the Fast setting.
function setupGlow() {
  if (composer) return;
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.55, 0.5, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(grade);
}
// colour grade: a touch more colour and contrast, warm days, cool blue nights, dark corners
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1.12 }, uCon: { value: 1.06 }, uVig: { value: 0.32 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uTint; uniform float uSat, uCon, uVig; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb * uTint;
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, uSat);
      col = (col - 0.5) * uCon + 0.5;
      vec2 d = vUv - 0.5; col *= 1.0 - uVig * smoothstep(0.25, 0.85, dot(d, d) * 2.2);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a);
    }`,
});

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020106);
scene.fog = new THREE.Fog(0x4a2216, RENDER_R * CS * 0.35, RENDER_R * CS - 4);
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.05, 2000);
const fitCamera = () => { camera.aspect = window.innerWidth / window.innerHeight; camera.fov = camera.aspect < 1 ? 88 : 72; camera.updateProjectionMatrix(); };
fitCamera();
scene.add(camera);

const hemi = new THREE.HemisphereLight(0x8a6a8a, 0x3a1a10, 0.9);
const amb = new THREE.AmbientLight(0xc08870, 0.45);
scene.add(hemi, amb);
const SUN_DIR = new THREE.Vector3(25, 30, 35).normalize();
const sun = new THREE.DirectionalLight(0xffe2c4, 2.6);
sun.castShadow = !LIGHT;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 200 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);
const lamp = new THREE.SpotLight(0xffe6c8, 0, 28, 0.8, 0.55, 1.0);
lamp.position.set(0, -0.2, 0.1);
camera.add(lamp); camera.add(lamp.target); lamp.target.position.set(0, -0.3, -5);
let sky = null, water = null, fogBase = 0;
let composer = null, bloom = null;
water = createWater(scene);
const lavaSea = createWater(scene, { lava: true });
const sunset = createSunset(scene), aurora = createAurora(scene), weather = createWeather(scene), prints = createPrints(scene);
const daySky = createDaySky(scene), farHills = createFarHills(scene), devils = createDustDevils(scene), clouds = createClouds(scene), plumes = createPlumes(scene), motes = createMotes(scene), shooting = createShootingStars(scene);
let weatherT = 30, weatherOn = false;

const atlas = buildAtlas();
const mat = new THREE.MeshLambertMaterial({ map: atlas.map, emissiveMap: atlas.emissiveMap, emissive: 0xffffff, emissiveIntensity: 0.9, vertexColors: true, alphaTest: 0.5 });
// low ground haze: dust (or mist) settles in valleys, canyons and craters
const hazeU = { uHaze: { value: 0 }, uHazeTop: { value: 30 } };
mat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, hazeU);
  sh.vertexShader = 'varying float vWY;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vWY = (modelMatrix * vec4(transformed, 1.0)).y;');
  sh.fragmentShader = 'varying float vWY; uniform float uHaze, uHazeTop;\n' + sh.fragmentShader.replace('#include <fog_fragment>', `#include <fog_fragment>
    #ifdef USE_FOG
      float hz = uHaze * smoothstep(uHazeTop, uHazeTop - 12.0, vWY) * smoothstep(3.0, 30.0, vFogDepth);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, hz);
    #endif`);
};
const cracks = buildCracks();
const crackMat = new THREE.MeshBasicMaterial({ map: cracks[0], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const crackBox = new THREE.Mesh(new THREE.BoxGeometry(1.004, 1.004, 1.004), crackMat);
crackBox.visible = false; scene.add(crackBox);
const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006)), new THREE.LineBasicMaterial({ color: 0x120604, transparent: true, opacity: 0.7 }));
outline.visible = false; scene.add(outline);

const smoke = new Cloud(scene, 240, { color: 0x5a4a44, size: 1.6, opacity: 0.55 });
const flames = new Cloud(scene, 400, { color: 0xffa040, size: 1.5, additive: true, opacity: 0.9 });
const bits = new Bits(scene);

// ---------------- game state ----------------
const freshState = () => ({
  inv: {}, order: [], hotbar: Array(9).fill(null), sel: 0,
  fixed: { patch: false, engine: false, fueltank: false, computer: false, launch: false },
  won: false, stats: { mined: 0, placed: 0, time: 0 },
  hp: MAX_HP, air: MAX_AIR, food: MAX_FOOD, boxes: {}, home: null, lost: null, crops: {},
});
let state = freshState();
let team = null;   // { code, world } when playing a world together
let station = null;    // { over: world id } while you are up in your space station
let visiting = null;   // { back, name } while you look around someone's base
let inCamp = false, friends = null, chat = null, quests = null, pets = null, hooks = null, treasures = null;
let world, player;
let playing = false, paused = false;
let sounds = null;   // world sounds, creatures, engines and warnings (sounds.js)
let shipMesh = null, launchT = -1, gameIsOver = false;

function loadSave() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function writeSave() {
  saveProfile();
  if (!world || launchT >= 0 || gameIsOver || visiting) return;
  const data = {
    v: 1, state: { ...state, fixed: { ...state.fixed, launch: false } },
    pos: player.pos, yaw: player.yaw, pitch: player.pitch, edits: world.serializeEdits(),
  };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* private mode: no saving */ }
}

// Repaint blocks, sky and light for a world
function applyLook(id) {
  station = null;
  look = worldParams(id);
  SAVE_KEY = saveKey(id);
  try { localStorage.setItem(LAST_KEY, id); } catch (e) { }
  const k = look.sky;
  buildAtlas(look.pal);
  nameGround(look.planet.surface);
  for (const key in iconCache) delete iconCache[key];
  for (const key in tileColors) delete tileColors[key];
  if (sky) { scene.remove(sky); sky.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
  sky = buildSky(scene, k, SUN_DIR, look.planet);
  if (adv) adv.reset();
  scene.fog.color.set(k.fog); fogBase = k.fog;
  scene.background.set(k.top);
  if (lavaSea) lavaSea.setLevel(look.terrain.lava ? look.terrain.sea + 0.75 : null);
  if (prints) prints.clear();
  if (plumes) plumes.reset();
  if (typeof sparkle !== 'undefined') { sparkle.on = false; sparkle.g.visible = false; sparkle.wait = 25; }
  if (water) water.setLevel(look.terrain.liquid && !look.terrain.lava ? look.terrain.sea + 0.9 : null, look.planet.id === 'lhs1140b' ? 0x2f6688 : 0x23889a);
  sun.color.set(k.sun); sun.intensity = k.sunI;
  hemi.color.set(k.hemi[0]); hemi.groundColor.set(k.hemi[1]); hemi.intensity = k.hemi[2];
  amb.color.set(k.amb[0]); amb.intensity = k.amb[1];
  renderer.toneMappingExposure = k.exposure;
  bits.gravity = physicsFor(look.gravity).gravity * 0.9;
  const name = look.planet.name;
  document.title = `Stranded on ${name}`;
  $('worldName').textContent = name;
  $('worldTemp').textContent = `${look.planet.real.tempC} °C`;
  $('winTitle').textContent = `You made it off ${name}!`;
}

function setupWorld(save, arriving = false) {
  if (world) for (const c of world.chunks.values()) if (c.mesh) { scene.remove(c.mesh); c.mesh.geometry.dispose(); }
  world = new World(look, inCamp ? 777 : look.planet.seed);
  if (station) world.decorate = decorateStation;
  else if (!inCamp) world.decorate = (w, cx, cz, put) => { decorateVillages(w, cx, cz, put); decorateRuins(w, cx, cz, put); };
  if (typeof vill !== 'undefined') { vill.clear(); herd.clear(); signs.clear(); sling.clear(); }
  if (typeof robot !== 'undefined') { robot.reset(); for (const f of resetHooks) f(); }
  if (inCamp || team) { const set0 = world.set.bind(world); world.set = (x, y, z, id, rec = true) => { set0(x, y, z, id, rec); if (rec && friends) friends.blockChanged(x, y, z, id); }; }
  state = save ? Object.assign(freshState(), save.state) : freshState();
  homeLv = 0; homeT = 0;
  waveMode.s = hardcore() ? '_hc' : '';
  if (creative() && !save) {
    state.fixed = { patch: true, engine: true, fueltank: true, computer: true, launch: false }; state.won = true; state.arrived = true;
    for (const k of ['rock', 'brick', 'metal', 'lamp', 'castle', 'window', 'door', 'skywall', 'soil']) if (ITEMS[k]) { state.inv[k] = 999; state.order.push(k); }
    state.hotbar = ['rock', 'brick', 'metal', 'lamp', 'castle', 'window', 'door', 'skywall', 'soil'];
  }
  if (inCamp && !save) { state.fixed = { patch: true, engine: true, fueltank: true, computer: true, launch: false }; state.won = true; state.arrived = true; campKit(); }
  if (profile.testAll && !state.won && !inCamp) { state.fixed = { patch: true, engine: true, fueltank: true, computer: true, launch: false }; state.won = true; state.arrived = true; }
  if (arriving && !save) { state.fixed = { patch: true, engine: true, fueltank: true, computer: true, launch: false }; state.won = true; state.arrived = true; }
  if (!station && !visiting) { profile.visited[look.planet.id] = true; saveProfile(); }
  const struct = shipNow(state.fixed);
  if (!state.arrived) for (const [x, z] of DEBRIS) struct.set(`${x},${world.column(x, z).h + 1},${z}`, B.METAL);
  for (const [k, id] of struct) world.structure.set(k, id);
  if (save && save.edits) world.loadEdits(save.edits);
  if (G && G.wilds && !station && !visiting && !inCamp && !team) G.wilds.onSetup(save);
  player = new Player(world);
  player.phys = physicsFor(look.gravity);
  if (save && save.pos) { Object.assign(player.pos, save.pos); player.yaw = save.yaw; player.pitch = save.pitch; }
  else {
    const sx = -8, sz = 10;
    player.pos = { x: sx + 0.5, y: world.surfaceY(sx, sz) + 1, z: sz + 0.5 };
    player.yaw = Math.atan2(-(SHIP_CENTER.x - player.pos.x), -(SHIP_CENTER.z - player.pos.z));
    player.pitch = -0.06;
  }
  if (shipMesh) { scene.remove(shipMesh); shipMesh = null; }
  launchT = -1;
  renderHotbar(); renderGoal();
}

// ---------------- pebbles: small loose stones lying on open ground (just for looks)
const pebbleGeo = new THREE.IcosahedronGeometry(0.5, 0);
const pebbleMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
const PEBBLE_ON = new Set([B.REDDIRT, B.DUST, B.DARKSAND, B.TANROCK, B.PALECLAY, B.BLACKROCK, B.SAND, B.TRACKS, B.FROST, B.ICE, B.SALT, B.STONE]);
const PEBBLE_COLS = { glass: [0x8a94c8, 0x3a3a6a, 0xb8a0ff], tide: [0x9aa8b0, 0x5e6c74, 0xe8e0d0], ring: [0x8a6a3a, 0xc8b8a0, 0x5a4028], mars: [0x5a4640, 0x7a6e68, 0x3a3236, 0x8a5a40, 0x9a8a80], moon: [0x8a8884, 0x5e5c5a, 0xb0aca4], europa: [0x8e7a6a, 0xb8b0a8, 0x6a5a50], proxima: [0x3a2a2a, 0x5a4440, 0x7a6a60], trappist1e: [0x5a5c56, 0x7a7c74, 0x8f9089], lhs1140b: [0x6a727c, 0x8d9298, 0xa8adb3] };
aliasable(PEBBLE_COLS);
const _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pe = new THREE.Euler(), _pv = new THREE.Vector3(), _ps = new THREE.Vector3(), _pc = new THREE.Color();
function makePebbles(c) {
  const cols = PEBBLE_COLS[look.planet.id] || PEBBLE_COLS.mars, spots = [];
  for (let lx = 0; lx < CS; lx++) for (let lz = 0; lz < CS; lz++) {
    const x = c.cx * CS + lx, z = c.cz * CS + lz;
    const r = hash3(x, 3, z, 201); if (r < 0.9) continue;
    if (Math.hypot(x, z) < 9) continue;
    let y = H - 1; while (y > 0 && !BLOCKS[c.data[lx + lz * CS + y * CS * CS]].solid) y--;
    const id = c.data[lx + lz * CS + y * CS * CS];
    if (!PEBBLE_ON.has(id) || (y + 1 < H && c.data[lx + lz * CS + (y + 1) * CS * CS] !== B.AIR)) continue;
    const n = 1 + Math.floor(hash3(x, 4, z, 202) * 3);
    for (let k = 0; k < n; k++) spots.push([lx + 0.15 + hash3(x, k, z, 203) * 0.7, y + 1, lz + 0.15 + hash3(x, k, z, 204) * 0.7, hash3(x, k, z, 205), hash3(x, k, z, 206)]);
  }
  if (!spots.length) return null;
  const m = new THREE.InstancedMesh(pebbleGeo, pebbleMat, spots.length);
  spots.forEach(([px, py, pz, a, b], i) => {
    const sz = 0.12 + a * 0.26;
    _pe.set(a * 3, b * 6, a * b * 2); _pq.setFromEuler(_pe);
    _pm.compose(_pv.set(px, py + sz * 0.25, pz), _pq, _ps.set(sz * (1 + b * 0.5), sz * 0.6, sz));
    m.setMatrixAt(i, _pm); m.setColorAt(i, _pc.set(cols[Math.floor(b * cols.length) % cols.length]));
  });
  m.castShadow = false; m.receiveShadow = true;
  return m;
}

// ---------------- chunks ----------------
function updateChunks(budgetMs) {
  const t0 = performance.now();
  const pcx = Math.floor(player.pos.x / CS), pcz = Math.floor(player.pos.z / CS);
  const todo = [];
  for (let dx = -RENDER_R; dx <= RENDER_R; dx++) for (let dz = -RENDER_R; dz <= RENDER_R; dz++) {
    const d = dx * dx + dz * dz;
    if (d > RENDER_R * RENDER_R + 1) continue;
    const cx = pcx + dx, cz = pcz + dz;
    const c = world.hasChunk(cx, cz) ? world.chunk(cx, cz) : null;
    if (!c || c.dirty || !c.mesh) todo.push([d, cx, cz]);
  }
  todo.sort((a, b) => a[0] - b[0]);
  let done = 0;
  for (const [, cx, cz] of todo) {
    if (done > 0 && performance.now() - t0 > budgetMs) break;
    const c = world.chunk(cx, cz);
    const geo = meshChunk(world, c);
    if (c.mesh) { c.mesh.geometry.dispose(); c.mesh.geometry = geo; }
    else {
      c.mesh = new THREE.Mesh(geo, mat);
      c.mesh.position.set(cx * CS, 0, cz * CS);
      c.mesh.castShadow = c.mesh.receiveShadow = true;
      scene.add(c.mesh);
    }
    if (c.pebbles) { c.mesh.remove(c.pebbles); c.pebbles.dispose(); c.pebbles = null; }
    if (!race.active && (c.pebbles = makePebbles(c))) c.mesh.add(c.pebbles);
    c.dirty = false; done++;
  }
  // drop far chunks
  for (const [k, c] of world.chunks) {
    const d = Math.max(Math.abs(c.cx - pcx), Math.abs(c.cz - pcz));
    if (c.mesh && d > RENDER_R + 2) { scene.remove(c.mesh); c.mesh.geometry.dispose(); if (c.pebbles) { c.pebbles.dispose(); c.pebbles = null; } c.mesh = null; c.dirty = true; }
    if (d > RENDER_R + 5) world.chunks.delete(k);
  }
  return todo.length - done;
}

// ---------------- inventory ----------------
const iconCache = {};
function icon(item) {
  if (!iconCache[item]) {
    const it = ITEMS[item];
    const bt = it.block && BLOCKS[it.block].tiles;
    iconCache[item] = !it.block ? itemIcon(item) : BLOCKS[it.block].low ? flatIcon(bt.top) : BLOCKS[it.block].see ? flatIcon(typeof bt === 'string' ? bt : bt.side) : blockIcon(bt);
  }
  return iconCache[item];
}
const has = (item) => state.inv[item] || 0;
function toolTier() { let t = 0; for (const k in state.inv) if (ITEMS[k].tool) t = Math.max(t, ITEMS[k].tier); return t; }
function toolName() { const t = toolTier(); return t === 0 ? 'Bare hands' : Object.values(ITEMS).find(i => i.tool && i.tier === t).name; }

let lastToast = null;
function toast(text, item) {
  const now = performance.now();
  if (item && lastToast && lastToast.item === item && now - lastToast.t < 2000 && lastToast.el.isConnected) {
    lastToast.n += 1; lastToast.t = now;
    lastToast.el.textContent = `+${lastToast.n} ${ITEMS[item].name}`;
    lastToast.el.style.animation = 'none'; void lastToast.el.offsetWidth; lastToast.el.style.animation = '';
    return;
  }
  const box = $('toasts');
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = text;
  box.appendChild(el);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => el.remove(), 2600);
  lastToast = item ? { item, el, n: 1, t: now } : null;
}

function give(item, n = 1, quiet = false) {
  state.inv[item] = has(item) + n;
  if (!state.order.includes(item)) state.order.push(item);
  if ((ITEMS[item].block || ITEMS[item].food || ITEMS[item].seed || ITEMS[item].hold || ITEMS[item].drink) && !state.hotbar.includes(item)) {
    const i = state.hotbar.indexOf(null);
    if (i >= 0) state.hotbar[i] = item;
  }
  if (!quiet) toast(`+${n} ${ITEMS[item].name}`, n === 1 ? item : null);
  renderHotbar();
}
function take(item, n = 1) {
  if (creative() && (ITEMS[item].block || ITEMS[item].hold) && state.inv[item] >= 999) return;
  state.inv[item] = has(item) - n;
  if (state.inv[item] <= 0) {
    delete state.inv[item];
    const i = state.hotbar.indexOf(item); if (i >= 0) state.hotbar[i] = null;
  }
  renderHotbar();
}

function renderHotbar() {
  const hb = $('hotbar');
  hb.innerHTML = '';
  state.hotbar.forEach((item, i) => {
    const s = document.createElement('div');
    s.className = 'slot' + (i === state.sel ? ' sel' : '');
    s.innerHTML = `<span class="k">${i + 1}</span>` + (item ? `<img src="${icon(item)}" alt="${ITEMS[item].name}"><span class="n">${creative() && has(item) >= 999 ? '∞' : has(item)}</span>` : '');
    s.onclick = () => { state.sel = i; sfx.select(); renderHotbar(); };
    hb.appendChild(s);
  });
  const it = state.hotbar[state.sel];
  $('tool').textContent = `${creative() ? 'Creative' : toolName()}${it ? (ITEMS[it].block ? '  ·  placing ' : '  ·  holding ') + ITEMS[it].name : ''}`;
}

// ---------------- goals ----------------
// Same tips, in words that fit a touch screen
function says(t) {
  if (!TOUCH) return t;
  return t.replace(/Press E and make/g, 'Open your Bag and make').replace(/\(E\)/g, '(Bag)')
    .replace(/Walk to the ship and press F/g, 'Walk to the ship and tap Ship').replace(/press F and take off/g, 'tap Ship and take off')
    .replace(/Hold left click to dig by hand/g, 'Hold Dig to dig by hand').replace(/Press F to open the ship/g, 'Tap Ship to open it')
    .replace(/Press E to open your bag/g, 'Tap Bag (top right)').replace(/Open your bag \(E\)/g, 'Tap Bag (top right)')
    .replace(/hold left click on it/g, 'hold Dig').replace(/and press F to fit it/g, 'and tap Ship to fit it').replace(/press F and take off/g, 'tap Ship and take off')
    .replace(/right click or F/g, 'tap Ship').replace(/\(1 to 9\)/g, '(tap a slot at the bottom)').replace(/Walk up to the ship first/g, 'Walk up to the ship first');
}
function nextTip() {
  const f = state.fixed, t = toolTier();
  if (state.won) {
    const n = wavesOn(look.planet.id) + 1, w = adv.wave;
    if (w) return `Clear the wave! ${adv.enemies.filter(e => e.wave).length + w.todo.length} creatures left. Hold left click to hit.`;
    if (state.lost) return 'Your lost bag is marked on the screen. Walk over it to get your things back.';
    if (n > LAST_WAVE) return `You beat every wave here. Fly to a new world from the ship's star map.`;
    if (!profile.gear.weapon) return has('forge') ? 'Place your Forge, then right click it and make a Rock club.' : 'Make a Forge in your bag (E), place it, then use it to make a Rock club.';
    const c = adv.canStart(n);
    if (!c.ok) return `Wave ${n} needs the ${Object.values(ITEMS).find(i => i.weapon === c.need).name}. Make it at your Forge.`;
    return `Start wave ${n} at the Wave beacon next to the ship. Fly to other worlds from the ship's star map.`;
  }
  return says(stepNow().text);
}
// ---- the next step before the ship is fixed: one clear thing to do, and where it is
const RAW = { rock: B.ROCK, stone: B.STONE, iron: B.IRON, ice: B.ICE, crystal: B.CRYSTAL };
const RAW_WORDS = {
  rock: 'grey Rock blocks lying on the ground',
  stone: 'Dark stone (just under the ground, use your pickaxe)',
  iron: 'Iron: dark stone with silver specks, a few blocks down',
  ice: 'Ice: pale blue blocks',
  crystal: 'Purple crystal: it glows, deep down or in craters',
};
// what raw blocks are still missing to make an item (Metal sheets come from Iron)
function missingFor(need) {
  const out = {};
  let sheetsShort = Math.max(0, (need.sheet || 0) - has('sheet'));
  for (const [k, n] of Object.entries(need)) {
    if (k === 'sheet') continue;
    const short = n - has(k); if (short > 0) out[k] = short;
  }
  if (sheetsShort > 0) { const ironShort = sheetsShort - has('iron'); if (ironShort > 0) out.iron = ironShort; }
  return out;
}
function stepNow() {
  const f = state.fixed, t = toolTier();
  const make = (name) => ({ text: `Open your bag (E) and press Make next to ${name}.`, bag: true });
  const dig = (k, n, why) => ({ text: `Dig ${n} more ${RAW_WORDS[k]}. ${why} Follow the arrow at the top.`, block: RAW[k], label: ITEMS[k].name });
  if (t < 1) return has('rock') >= 4 ? make('Rock pickaxe') : { ...dig('rock', 4 - has('rock'), 'You need 4 to make a pickaxe.'), text: `Dig 4 grey Rock blocks lying around (${has('rock')} of 4). Walk up to one and hold left click on it. Follow the arrow at the top.` };
  const ready = PARTS.find(p => !f[p.id] && has(p.id) > 0);
  if (ready) return { text: `Your ${ready.name} is made! Walk to the ship (follow the arrow) and press F to fit it.`, ship: true };
  if (PARTS.every(p => f[p.id])) return { text: 'Everything is fixed! Walk to the ship, press F and take off.', ship: true };
  const jobs = myJobs();
  const part = jobs.find(p => !f[p.id]) || PARTS.find(p => !f[p.id]);
  const r = RECIPES.find(x => x.out === part.id);
  const miss = missingFor(r.need);
  // crystal needs the Iron drill first
  if (miss.crystal || (r.need.crystal && t < 2)) {
    if (t < 2) {
      const dm = missingFor(RECIPES.find(x => x.out === 'drill').need);
      const k = Object.keys(dm)[0];
      if (k) return dig(k, dm[k], `It is for an Iron drill, which digs Purple crystal.`);
      if (has('sheet') < 2) return make('Metal sheet');
      return make('Iron drill');
    }
  }
  const k = ['rock', 'stone', 'iron', 'ice', 'crystal'].find(x => miss[x]);
  if (k) return dig(k, miss[k], `It is for the ${part.name} (part ${PARTS.indexOf(part) + 1} of 4).`);
  if ((r.need.sheet || 0) > has('sheet')) return make('Metal sheet');
  return make(part.name);
}
// find the nearest block of a kind around you (checked once a second)
let wayT = 0, wayTarget = null, wayFor = null;
function findNear(id) {
  const px = Math.floor(player.pos.x), py = Math.floor(player.pos.y), pz = Math.floor(player.pos.z);
  let best = null, bd = 1e9;
  for (let r = 0; r <= 28 && !best; r += 4) {
    for (let x = px - r - 4; x <= px + r + 4; x++) for (let z = pz - r - 4; z <= pz + r + 4; z++) {
      if (Math.max(Math.abs(x - px), Math.abs(z - pz)) < r - 0) continue;
      for (let y = Math.max(1, py - 22); y <= py + 8; y++) {
        if (world.get(x, y, z) !== id) continue;
        const open = world.get(x, y + 1, z) === B.AIR;
        if (id === B.ROCK && !open) continue;                       // loose rocks: the ones you can see
        const d = Math.hypot(x - px, z - pz) + Math.abs(y - py) * 1.5 + (open ? 0 : 5);
        if (d < bd) { bd = d; best = { x: x + 0.5, y, z: z + 0.5 }; }
      }
    }
  }
  return best;
}
const wayMark = (() => {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 14, 0.18), new THREE.MeshBasicMaterial({ color: 0xffe070, transparent: true, opacity: 0.35, depthWrite: false }));
  beam.position.y = 7.5; g.add(beam);
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#ffd040'; x.strokeStyle = '#1a0905'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(12, 14); x.lineTo(52, 14); x.lineTo(32, 52); x.closePath(); x.stroke(); x.fill();
  const arrow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
  arrow.scale.set(1.1, 1.1, 1); g.add(arrow); g.userData.arrow = arrow;
  g.visible = false; scene.add(g); return g;
})();
function updateWay(dt) {
  const box = $('compass');
  if (!playing || state.won || inCamp) { wayMark.visible = false; return false; }
  const st = stepNow();
  wayT -= dt;
  const key = st.block || (st.ship ? 'ship' : 'bag');
  if (wayT <= 0 || key !== wayFor || (st.block && wayTarget && world.get(Math.floor(wayTarget.x), wayTarget.y, Math.floor(wayTarget.z)) !== st.block)) {
    wayT = 1; wayFor = key;
    wayTarget = st.block ? findNear(st.block) : st.ship ? { x: SHIP_CENTER.x, y: SHIP_BASE, z: SHIP_CENTER.z } : null;
  }
  $('hint').classList.toggle('big', !!st.bag);
  if (st.bag) { if (!panelOpen()) $('hint').textContent = says('Press E to open your bag'); }
  if (!wayTarget) { wayMark.visible = false; box.classList.add('hide'); return true; }
  const d = new THREE.Vector3(wayTarget.x - player.pos.x, 0, wayTarget.z - player.pos.z);
  const dist = d.length();
  box.classList.remove('hide');
  box.querySelector('span').textContent = st.ship ? 'Ship' : st.label;
  let rel = Math.atan2(-d.x, -d.z) - player.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  box.querySelector('.arrow').style.transform = `rotate(${-rel}rad)`;
  const dy = wayTarget.y - Math.floor(player.pos.y);
  $('shipDist').textContent = `${Math.round(dist)} m${dy < -1 ? `, ${-dy} down` : dy > 2 ? `, ${dy} up` : ''}`;
  wayMark.visible = !st.ship && dist > 1.2;
  wayMark.userData.arrow.visible = dist > 3;
  wayMark.position.set(wayTarget.x, wayTarget.y + 1, wayTarget.z);
  wayMark.userData.arrow.position.y = 0.9 + Math.abs(Math.sin(clock.elapsedTime * 3)) * 0.5;
  return true;
}
function renderGoal() {
  if (inCamp) {
    const n = friends ? friends.others.size : 0;
    $('goal').innerHTML = `<h3>Friends' camp</h3><ul><li>${n ? `${n} friend${n > 1 ? 's' : ''} here with you` : 'Nobody else here right now'}</li><li>Build together: everything is shared</li></ul><div class="tip">${says('T to say something. Look at a friend and right click to give a gift. K to build.')}</div>`;
    return;
  }
  const f = state.fixed;
  const items = PARTS.map(p => {
    const ok = f[p.id];
    const made = !ok && has(p.id) > 0;
    return `<li class="${ok ? 'done' : ''}">${ok ? '✔' : made ? '◆' : '○'} ${p.name}${made ? ' (ready to fit)' : ''}</li>`;
  }).join('');
  if (visiting) {
    $('goal').innerHTML = `<h3></h3><ul><li>On ${planetById(look.planet.id).name}</li><li>Just looking: nothing can be dug or built here</li></ul><div class="tip">Walk around for ideas. Press Go home at the top when you are done.</div>`;
    $('goal').querySelector('h3').textContent = `${visiting.name} base`;
    return;
  }
  if (station) {
    $('goal').innerHTML = `<h3>Your space station</h3><ul><li>High above ${planetById(station.over).name}</li><li>No monsters, low gravity</li></ul><div class="tip">Build out from the deck as far as you like. Open your ship for a free fuel cell every day, the Ship builder, or to fly back down.</div>`;
    return;
  }
  const wg = state.won && G.wilds ? G.wilds.goal() : null;
  if (wg) { $('goal').innerHTML = `<h3></h3><ul>${wg.lines.map(l => `<li>${l}</li>`).join('')}</ul><div class="tip">${wg.tip}</div>`; $('goal').querySelector('h3').textContent = wg.title; return; }
  if (state.won) {
    const id = look.planet.id, done = wavesOn(id), st = stageOf(Math.min(LAST_WAVE, done + 1));
    $('goal').innerHTML = `<h3>${look.planet.name}: wave ${done} of ${LAST_WAVE}</h3><ul><li>Stage: ${st.name} (waves ${st.from} to ${st.to})</li><li>Weapon: ${adv.weapon().name}</li></ul><div class="tip">${says(nextTip())}</div>`;
    return;
  }
  $('goal').innerHTML = `<h3>Fix your ship${team ? ` · team ${team.code}` : ''}</h3><ul>${items}</ul>${team ? `<div class="tip">Team of ${teamSize()}. Your jobs: <b>${myJobs().map(p => p.name).join(', ')}</b></div>` : ''}<div class="tip next"><b>Next:</b> ${says(nextTip())}</div>`;
}

// ---------------- bag and crafting ----------------
function canMake(r) { return Object.entries(r.need).every(([k, n]) => has(k) >= n); }
function make(r) {
  if (!canMake(r)) { sfx.deny(); return; }
  G.track('make');
  for (const [k, n] of Object.entries(r.need)) take(k, n);
  if (r.out === 'scanner') profile.scanner = Math.max(1, profile.scanner);
  else if (r.out === 'rover') { profile.rover = true; saveProfile(); document.body.classList.add('hasrover'); }
  else if (r.out === 'stationkit') { profile.station = { made: Date.now(), over: look.planet.id }; saveProfile(); G.track('build', 20); setTimeout(() => banner('Your space station is ready!', 'Walk up to your ship and pick "Fly up to your station". No monsters up there, low gravity, a free fuel cell every day and lots of room to build.'), 300); }
  else give(r.out, r.n, true);
  toast(`Made ${r.n > 1 ? r.n + ' × ' : ''}${ITEMS[r.out].name}${r.out === 'scanner' ? says('. Press Q to scan.') : r.out === 'rover' ? says('. Press V to drive it.') : ''}`);
  sfx.craft(); renderBag(); renderGoal(); writeSave();
}
function renderBag() {
  const wp = profile.gear.weapon ? ITEMS[profile.gear.weapon].name : 'none yet';
  const sh = profile.gear.shield ? ITEMS[profile.gear.shield].name : 'none';
  $('bagTool').textContent = `Tool: ${toolName()} · Weapon: ${wp} · Shield or armour: ${sh} · Coins: ${profile.coins}`;
  const inv = $('inv');
  const owned = state.order.filter(k => has(k) > 0);
  inv.innerHTML = owned.length ? '' : '<p class="sub">Empty. Dig something!</p>';
  const hold = (k) => { const j = state.hotbar.indexOf(k); if (j >= 0) state.hotbar[j] = null; state.hotbar[state.sel] = k; renderHotbar(); renderBag(); toast(`Holding ${ITEMS[k].name} (slot ${state.sel + 1})`); };
  for (const k of owned) {
    const s = document.createElement('div'); s.className = 'slot'; s.title = ITEMS[k].name;
    s.innerHTML = `<img src="${icon(k)}" alt=""><span class="n">${creative() && has(k) >= 999 ? '∞' : has(k)}</span>`;
    if (ITEMS[k].block || ITEMS[k].food || ITEMS[k].seed || ITEMS[k].hold || ITEMS[k].drink) { s.classList.add('can'); s.onclick = () => hold(k); }
    inv.appendChild(s);
  }
  if (owned.length) { const p = document.createElement('p'); p.className = 'sub tiny'; p.textContent = 'Tap a block or some food to hold it in the slot you picked.'; inv.appendChild(p); }
  if (creative()) {
    // every block there is, as many as you like
    const list = $('recipes'); list.innerHTML = '<p class="sub" style="margin:0 0 6px">Tap one to hold it.</p>';
    const grid = document.createElement('div'); grid.className = 'inv';
    for (const k of CREATIVE_BLOCKS()) {
      const s = document.createElement('div'); s.className = 'slot can'; s.title = ITEMS[k].name;
      s.innerHTML = `<img src="${icon(k)}" alt="">`;
      s.onclick = () => { state.inv[k] = 999; if (!state.order.includes(k)) state.order.push(k); hold(k); };
      grid.appendChild(s);
    }
    list.appendChild(grid);
    $('bagTool').textContent = 'Creative mode: every block, as many as you like. Digging is instant. Fly with ' + (TOUCH ? 'the Fly button.' : 'G.');
    return;
  }
  $('makeHead').textContent = creative() ? 'All blocks' : 'Make';
  const list = $('recipes'); list.innerHTML = '';
  if (state.won) {
    const bb = document.createElement('button'); bb.className = 'buildbtn'; bb.textContent = 'Build: colourful blocks, castles and houses (K)';
    bb.onclick = () => { closePanels(); openPanel('buildPanel'); }; list.appendChild(bb);
    list.appendChild(renderRigSlots());
  }
  for (const r of RECIPES) {
    if (ITEMS[r.out].tool && toolTier() >= ITEMS[r.out].tier) continue;      // already have it
    if (ITEMS[r.out].part && (state.fixed[r.out] || has(r.out))) continue;    // done
    if (r.after === 'won' && !state.won) continue;
    if (r.out === 'scanner' && profile.scanner) continue;
    if (r.out === 'rover' && profile.rover) continue;
    if (r.out === 'stationkit' && (profile.station || !state.won)) continue;
    if (r.once && ITEMS[r.out].hold && has(r.out)) continue;
    if (!state.won && ['forge', 'box', 'bed', 'airmaker'].includes(r.out) && !canMake(r)) continue;
    const row = document.createElement('div');
    row.className = 'recipe' + (ITEMS[r.out].part ? ' part' : '');
    const needs = Object.entries(r.need).map(([k, n]) => `<span class="${has(k) >= n ? 'have' : 'miss'}">${ITEMS[k].name} ${Math.min(has(k), n)}/${n}</span>`).join(' · ');
    row.innerHTML = `<img src="${icon(r.out)}" alt=""><div><div class="nm">${ITEMS[r.out].name}${r.n > 1 ? ' × ' + r.n : ''}</div><div class="needs">${needs}</div><div class="note">${r.note}</div></div>`;
    const b = document.createElement('button'); b.textContent = 'Make'; b.disabled = !canMake(r);
    b.onclick = () => make(r);
    row.appendChild(b); list.appendChild(row);
  }
}

const NOT_IN_CREATIVE = new Set(['rig', 'trophy', 'flag']);
const CREATIVE_BLOCKS = () => Object.keys(ITEMS).filter(k => (ITEMS[k].hold || (ITEMS[k].block && !BLOCKS[ITEMS[k].block].ship)) && !NOT_IN_CREATIVE.has(k));
// ---- potions: drink one for a few minutes of something special
function drink(item) {
  const it = ITEMS[item];
  take(item, 1); give('bottle', 1, true); sfx.drink(); G.track('potion');
  if (it.drink === 'heal') { adv.heal(14); toast('You drank a Healing potion. Health up!'); return; }
  state.fx = state.fx || {};
  state.fx[it.drink] = Math.max(state.fx[it.drink] || 0, 0) + it.secs;
  toast(`You drank a ${it.name}! ${FX_NAMES[it.drink]} for ${Math.round(state.fx[it.drink] / 60)} minutes.`);
  note(look.planet.id, item);
}
function updateFx(dt) {
  const fx = state.fx || {};
  if (!panelOpen()) for (const k in fx) { if (fx[k] > 0) { fx[k] -= dt; if (fx[k] <= 0) { delete fx[k]; toast(`${FX_NAMES[k]} wore off.`); } } }
  const ride = G.mounts && G.mounts.riding ? G.mounts.ride() : null;
  player.speedMul = (fx.speed > 0 ? 1.5 : 1) * (ride ? ride.speed : 1);
  player.jumpMul = (fx.jump > 0 ? 1.45 : 1) * (ride ? ride.jump : 1);
  if (fx.night > 0) { amb.intensity = Math.max(amb.intensity, 1.3); nightCover.material.opacity *= 0.25; }
}
function renderBrew() {
  const el = $('brewList'); el.innerHTML = '';
  for (const r of BREW_RECIPES) {
    const ok = canMake(r), it = ITEMS[r.out];
    const row = document.createElement('div'); row.className = 'recipe';
    const needs = Object.entries(r.need).map(([k, n]) => `<span class="${has(k) >= n ? 'have' : 'miss'}">${ITEMS[k].name} ${Math.min(has(k), n)}/${n}</span>`).join(' · ');
    row.innerHTML = `<img src="${icon(r.out)}" alt=""><div><div class="nm">${it.name}</div><div class="needs">${needs}</div><div class="note">${r.note}</div></div>`;
    const b = document.createElement('button'); b.textContent = 'Make'; b.disabled = !ok;
    b.onclick = () => { if (!canMake(r)) return; for (const [k, n] of Object.entries(r.need)) take(k, n); give(r.out, 1, true); sfx.craft(); G.track('brew'); toast(`Made a ${it.name}. Hold it and Use to drink it.`); renderBrew(); writeSave(); };
    row.appendChild(b); el.appendChild(row);
  }
}
// ---------------- ship ----------------
// the ship standing by the landing spot: your own design once it is built and the old ship is fixed
function shipNow(fixed) {
  const base = shipBlocks(fixed), d = G.shipyard ? G.shipyard.D() : null;
  if (station) for (const [k, id] of base) if (id === B.BEACON) base.set(k, B.AIR);    // no waves up in the station
  if (!d || !d.built || !PARTS.every(p => fixed[p.id])) return base;
  const m = new Map();
  for (const [k, id] of base) m.set(k, id === B.BEACON && !station ? id : B.AIR);
  if (d.old) for (const k of designBlocks(d.old, 0, SHIP_BASE, 0).keys()) m.set(k, B.AIR);
  for (const [k, id] of designBlocks(d.built.cells, 0, SHIP_BASE, 0)) m.set(k, fixed.launch || id !== B.ENGINE_ON ? id : B.ENGINE);
  return m;
}
function nearShip() { return camera.position.distanceTo(SHIP_CENTER) < 9; }
function renderShip() {
  const box = $('parts'); box.innerHTML = '';
  for (const p of PARTS) {
    const ok = state.fixed[p.id];
    const el = document.createElement('div'); el.className = 'shippart' + (ok ? ' fixed' : '');
    el.innerHTML = `<img src="${icon(p.id)}" alt=""><div><div>${p.name}</div><div class="st">${ok ? 'Fixed' : has(p.id) ? 'Ready to fit' : p.hint}</div></div>`;
    if (!ok) {
      const b = document.createElement('button'); b.textContent = has(p.id) ? 'Fit it' : 'Not made yet'; b.disabled = !has(p.id);
      b.onclick = () => install(p.id);
      el.children[1].appendChild(b);
    }
    box.appendChild(el);
  }
  const allFixed = PARTS.every(p => state.fixed[p.id]);
  $('launchBtn').classList.toggle('hide', !allFixed);
  $('launchBtn').textContent = state.won ? 'Open the star map' : 'Take off';
  $('shipSub').textContent = state.won ? 'Your ship is ready to fly. Pick a world on the star map.' : 'Make each part in your bag (E), then fit it here.';
  if (state.won) {
    const row = document.createElement('div'); row.className = 'stationRow';
    const btn = (t, fn, dis) => { const b = document.createElement('button'); b.textContent = t; b.disabled = !!dis; b.onclick = fn; row.appendChild(b); };
    if (station) {
      btn(`Fly back down to ${planetById(station.over).name}`, () => leaveStation());
      const today = new Date().toDateString(), got = profile.station.fuelDay === today;
      btn(got ? 'Free fuel cell: come back tomorrow' : 'Take today\'s free fuel cell', () => { profile.station.fuelDay = today; give('fuelcell', 1, true); saveProfile(); sfx.coin(); toast('+1 Fuel cell from your station.'); renderShip(); writeSave(); }, got);
    } else if (profile.station) btn('Fly up to your station', () => enterStation(), team || inCamp);
    else row.innerHTML = '<p class="sub">Make a Station kit in your bag (E) to get your own space station high above the world.</p>';
    btn('Ship builder', () => { closePanels(false); bookWorld = '_yard'; openPanel('bookPanel'); });
    box.appendChild(row);
  }
}
function install(id) {
  if (!has(id)) return;
  take(id, 1);
  state.fixed[id] = true;
  world.setStructure(shipNow(state.fixed));
  sfx.install();
  toast(`${ITEMS[id].name} fitted!`);
  if (team) friends.setInfo('ship', { [id]: true });
  renderShip(); renderGoal(); writeSave();
}

function launch() {
  closePanels(false);
  state.fixed.launch = true;
  const blocks = shipNow(state.fixed);
  for (const [k, id] of blocks) if (id === B.BEACON || id === B.AIR) blocks.delete(k);
  const gone = new Map(); for (const k of blocks.keys()) gone.set(k, B.AIR);
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const k of blocks.keys()) { const v = k.split(',').map(Number); for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], v[a]); mx[a] = Math.max(mx[a], v[a]); } }
  const get = (x, y, z) => blocks.get(`${x + mn[0]},${y + mn[1]},${z + mn[2]}`) || 0;
  const geo = meshVolume(get, mx[0] - mn[0] + 1, mx[1] - mn[1] + 1, mx[2] - mn[2] + 1, false);
  shipMesh = new THREE.Mesh(geo, mat);
  shipMesh.position.set(mn[0], mn[1], mn[2]);
  shipMesh.castShadow = true;
  shipMesh.userData.base = mn[1];
  scene.add(shipMesh);
  world.setStructure(gone);
  launchT = 0;
  sfx.launch();
  if (document.pointerLockElement) document.exitPointerLock();
}
function landAgain() {
  $('win').classList.add('hide');
  launchT = -1; travelTo = null;
  if (shipMesh) { scene.remove(shipMesh); shipMesh.geometry.dispose(); shipMesh = null; }
  state.fixed.launch = false;
  world.setStructure(shipNow(state.fixed));
  renderGoal(); writeSave();
  resume();
}

// ---------------- the adventure: waves, finds, trader, star map ----------------
const nightCover = new THREE.Mesh(new THREE.SphereGeometry(850, 24, 16), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false }));
nightCover.renderOrder = -9; scene.add(nightCover);
let shakeAmt = 0;
const extraPanels = [];    // panels that new modules add (joined to the list below)
const G = {
  THREE, scene, camera, sfx, Cloud, bits, flames, smoke, sun, hemi, amb, nightCover,
  get world() { return world; }, get player() { return player; }, get state() { return state; }, get look() { return look; }, get sky() { return sky; },
  shipCenter: SHIP_CENTER, saveKey: () => SAVE_KEY, give, take, has, toast: (t) => toast(says(t)), renderHotbar, writeSave,
  nearShip: () => nearShip(), covered: () => covered(), active: () => playing && !panelOpen() && launchT < 0,
  openPanel: (id) => openPanel(id), closePanels: () => closePanels(), shake: (a) => { if (settings.feel && settings.feel.shake === false) return; shakeAmt = Math.max(shakeAmt, a); },
  swingArm: () => { swingT = 0.3; },
  godMode: params.has('god'), easy: params.has('easy'),
  banner, showFall, waveReward,
  calm: () => profile.free || inCamp || creative() || !!station || !!visiting,
  diff, running: () => keys.has('ShiftLeft') || keys.has('ShiftRight') || (TOUCH && tch.move && Math.hypot(tch.jx, tch.jy) > 0.92),
  hardcore, creative, gameOver: (why) => gameOver(why), note: (thing) => note(look.planet.id, thing), homeLv: () => homeLv, maxHp: () => MAX_HP,
  heal: (n) => adv.heal(n), icon: (k) => icon(k),
  creatures: () => adv.enemies.map(e => e.pos), waterLevel: () => (water ? water.level : null), addCoins: (n) => { profile.coins += n; saveProfile(); },
  held: () => state.hotbar[state.sel], handPos: () => ({ x: player.pos.x - Math.sin(player.yaw) * 0.6 + Math.cos(player.yaw) * 0.35, y: player.pos.y + 1.3, z: player.pos.z - Math.cos(player.yaw) * 0.6 - Math.sin(player.yaw) * 0.35 }),
  coins: () => profile.coins, fxOn: (k) => !!(state.fx && state.fx[k] > 0),
  hearts: (x, y, z) => bits.burst(x - 0.5, y - 0.5, z - 0.5, [new THREE.Color(0xff6a9a), new THREE.Color(0xffb0cc)]),
  touch: TOUCH, splash: (x, y, z) => bits.burst(x - 0.5, y - 0.3, z - 0.5, [new THREE.Color(0x9ad8f0), new THREE.Color(0xffffff)]),
  track: (ev, n) => { if (creative()) return; if (quests) quests.track(ev, n); if (G.season) G.season.track(ev, n); if (G.social) G.social.track(ev, n); if (G.badges) G.badges.track(ev); if (hooks) hooks.addXP(ev, n); if (ev === 'dragon') unlockSuit('dragon', 'You beat a dragon!'); },
  addPanel: (id) => { extraPanels.push(id); }, robotOwnsBuddy: true,
  onKill: (e) => { for (const f of killHooks) f(e); },
  home: () => ({ at: !!state.flag && atHome(state, player.pos), lv: homeLv, flag: state.flag, inside: (x, z) => !!state.flag && Math.abs(x - state.flag.x - 0.5) <= HOME_R + 0.5 && Math.abs(z - state.flag.z - 0.5) <= HOME_R + 0.5 }),
};
let homeLv = 0;
let swingT = 0;
const adv = createAdventure(G);
sounds = createSounds(G, adv);
const farm = createFarm(G);
const mach = createMachines(G);
const vill = createVillages(G);
const herd = createHerd(G);
const signs = createSigns(G);
const land = createLandMap(G);
const sling = createSling(G, adv);
const killHooks = [];
const frameHooks = [];
const startHooks = [];     // things to do when you start playing     // more things to update every frame while you play
const extraTabs = [];      // more pages in the book: { id, label(), render(sum, list) }
const robot = createRobot(G, adv);
const useHooks = [];       // Use (right click) on new things: return true when handled
const hintHooks = [];      // words under the crosshair for new things you stand next to
const statusHooks = [];    // one line of news under the bars (merchant ship, cargo race...)
const resetHooks = [];     // clear things when you change worlds
G.renderBook = () => renderBook();
const mounts = createMounts(G, adv), merchant = createMerchant(G, adv), raiders = createRaiders(G, adv), rival = createRival(G, adv), hatchery = createHatchery(G, adv);
G.onDragon = (w) => hatchery.onDragon(w); G.mounts = mounts;
killHooks.push((e) => raiders.onKill(e));
frameHooks.push((dt) => { if (inCamp || team || station || visiting) return; mounts.update(dt); merchant.update(dt); raiders.update(dt); rival.update(dt); });
frameHooks.push((dt) => { if (!inCamp && !station && !visiting) hatchery.update(dt); });
useHooks.push(() => mounts.use(), () => merchant.use());
hintHooks.push(() => merchant.hint(), () => mounts.hint());
statusHooks.push(() => rival.status(), () => merchant.status());
resetHooks.push(() => { mounts.clear(); merchant.reset(); raiders.reset(); rival.reset(); });
const ruins = createRuins(G, adv), events = createEvents(G, adv), season = createSeason(G);
G.points = (n) => season.add(n); G.season = season;
G.airMul = () => events.airMul();
const blockUseHooks = [(hit) => ruins.useBlock(hit)];
frameHooks.push((dt) => { if (inCamp || team || station || visiting) return; ruins.update(dt); events.update(dt); });
statusHooks.push(() => events.status(), () => ruins.status());
resetHooks.push(() => events.reset());
// ---- Version 37: ship builder and your own space station
G.mat = mat; G.inStation = () => !!station; G.bagItems = () => state.order.filter(k => has(k) > 0);
G.meshBlocks = (blocks) => {
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const k of blocks.keys()) { const v = k.split(',').map(Number); for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], v[a]); mx[a] = Math.max(mx[a], v[a]); } }
  const geo = meshVolume((x, y, z) => blocks.get(`${x + mn[0]},${y + mn[1]},${z + mn[2]}`) || 0, mx[0] - mn[0] + 1, mx[1] - mn[1] + 1, mx[2] - mn[2] + 1, false);
  return { geo, cx: (mx[0] - mn[0] + 1) / 2, cy: (mx[1] - mn[1] + 1) / 2, cz: (mx[2] - mn[2] + 1) / 2 };
};
G.refreshShip = () => { if (world && state && launchT < 0) world.setStructure(shipNow(state.fixed)); };
const shipyard = createShipyard(G); G.shipyard = shipyard;
// your own space station: a flat deck high above the world, with your ship docked on it
const ST_Y = SHIP_BASE - 1;
function decorateStation(w, cx, cz, put) {
  if (cx < -2 || cx > 2 || cz < -2 || cz > 2) return;
  for (let x = -12; x <= 16; x++) for (let z = -10; z <= 14; z++) {
    const edge = x === -12 || x === 16 || z === -10 || z === 14;
    put(x, ST_Y, z, (x + z) % 6 === 0 && !edge ? B.SHIPDARK : B.METAL);
    put(x, ST_Y - 1, z, B.SHIPDARK);
    if (edge) put(x, ST_Y + 1, z, (x + z) % 4 === 0 ? B.LAMP : B.SHIPDARK);
  }
  for (const [x, z] of [[-12, -10], [16, -10], [-12, 14], [16, 14]]) for (let y = 1; y <= 4; y++) put(x, ST_Y + y, z, y === 4 ? B.LAMP : B.METAL);
  for (let y = 1; y <= 3; y++) put(13, ST_Y + y, 11, y === 3 ? B.GLASS_ON : B.TANK);      // the fuel tower
}
const PLANET_COLS = { mars: 0xb5532e, moon: 0x9a9a96, europa: 0xd8cdb8, proxima: 0x8a3a2a, trappist1e: 0x3a6a8a, lhs1140b: 0x6a7a8a, glass: 0x8a7ad8, tide: 0x2a6aa8, ring: 0xc8a060 };
aliasable(PLANET_COLS);
const planetBelow = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 900; i++) { const v = 150 + Math.floor(Math.random() * 105); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(Math.random() * 256, Math.random() * 128, 2 + Math.random() * 10, 1 + Math.random() * 5); }
  const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter;
  const m = new THREE.Mesh(new THREE.SphereGeometry(520, 48, 32), new THREE.MeshLambertMaterial({ map: tex, fog: false }));
  m.renderOrder = -5; return m;
})();
function takeBag() { const c = { inv: state.inv, order: state.order, hotbar: state.hotbar, sel: state.sel }; state.inv = {}; state.order = []; state.hotbar = Array(9).fill(null); return c; }
function putBag(carry) {
  for (const k of carry.order) if (carry.inv[k]) { state.inv[k] = (state.inv[k] || 0) + carry.inv[k]; if (!state.order.includes(k)) state.order.push(k); }
  carry.hotbar.forEach((k, i) => { if (k && !state.hotbar.includes(k)) { const j = state.hotbar[i] ? state.hotbar.indexOf(null) : i; if (j >= 0) state.hotbar[j] = k; } });
}
function enterStation(quick) {
  if (!profile.station || station || inCamp || team) return;
  const over = look.planet.id, carry = takeBag();
  writeSave();
  closePanels(false);
  $('travelText').innerHTML = `Flying up to <b>your space station</b><br><span class="sub">high above ${look.planet.name}</span>`;
  if (!quick) openPanel('travel');
  const go = () => {
    applyLook('moon');                     // space looks: black sky, stars, no air
    try { localStorage.setItem(LAST_KEY, over); } catch (e) { }
    station = { over };
    look = { ...look, gravity: 0.3, terrain: { ...look.terrain, void: true, liquid: false, lava: false, sea: 0 } };
    SAVE_KEY = saveKey('station');
    if (water) water.setLevel(null); if (lavaSea) lavaSea.setLevel(null);
    const save = loadSave();
    setupWorld(save, true);
    putBag(carry);
    if (!save) { Object.assign(player.pos, { x: -8.5, y: SHIP_BASE, z: 10.5 }); player.yaw = Math.atan2(-(SHIP_CENTER.x - player.pos.x), -(SHIP_CENTER.z - player.pos.z)); }
    const p = planetById(over);
    planetBelow.material.color.set(PLANET_COLS[over] || 0x888888); planetBelow.position.set(0, -560, 0); scene.add(planetBelow);
    document.title = `Stranded: your station above ${p.name}`; $('worldName').textContent = `Station above ${p.name}`; $('worldTemp').textContent = 'No monsters';
    renderHotbar(); renderGoal(); updateChunks(200); writeSave();
    closePanels(); sfx.install();
    banner('Your space station', `High above ${p.name}. No monsters and low gravity. Build as far out as you like. Take a free fuel cell every day at your ship.`);
    G.track('ride');
  };
  if (quick) go(); else setTimeout(go, 1800);
}
function leaveStation(quick) {
  if (!station) return;
  const over = station.over, carry = takeBag();
  writeSave();
  closePanels(false);
  $('travelText').innerHTML = `Flying back down to <b>${planetById(over).name}</b>`;
  if (!quick) openPanel('travel');
  const go = () => {
    scene.remove(planetBelow);
    applyLook(over);
    setupWorld(loadSave(), true);
    putBag(carry);
    Object.assign(player.pos, { x: -6.5, y: world.surfaceY(-7, 6) + 1, z: 6.5 });
    player.yaw = Math.atan2(-(SHIP_CENTER.x - player.pos.x), -(SHIP_CENTER.z - player.pos.z)); player.pitch = -0.1;
    renderHotbar(); renderGoal(); updateChunks(200); writeSave();
    closePanels(); sfx.install();
  };
  if (quick) go(); else setTimeout(go, 1800);
}
frameHooks.push(() => {
  if (!station) return;
  scene.background.set(0x02030a); nightCover.material.opacity = 0;
  planetBelow.position.x = camera.position.x; planetBelow.position.z = camera.position.z; planetBelow.rotation.y += 0.00005;
  if (player.pos.y < SHIP_BASE - 25) { Object.assign(player.pos, { x: -8.5, y: SHIP_BASE + 1, z: 10.5 }); if (player.vel) player.vel.y = 0; toast('You drifted off the station. Your suit pulled you back.'); }
});
G.enterStation = enterStation; G.leaveStation = leaveStation; G.station = () => station || visiting;
// ---- Version 38: playing with others (leaderboards, clans, market, base visits, raids)
G.adv = adv; G.hasRobot = () => hasRobot();
G.myStats = () => { let waves = 0, dragons = 0; for (const p of PLANETS) { const w = wavesOn(p.id); waves += w; if (w >= LAST_WAVE) dragons++; } return { waves, dragons, season: (profile.season && profile.season.pts) || 0, coins: profile.coins }; };
G.worldName = (id) => (isPlanet(id) ? planetById(id).name : 'a world');
G.calmPlace = () => !!(inCamp || station || visiting || creative() || race.active);
G.team = () => (team ? { code: team.code, size: Math.max(1, friends.team().length) } : null);
G.sendTeam = (id, d) => friends.setInfo(id, d);
G.baseSnapshot = () => {
  const f = state.flag; if (!f) return null;
  const R = HOME_R + 4, out = [];
  for (const [k, m] of world.edits) {
    const [cx, cz] = k.split(',').map(Number);
    if (cx * CS + CS < f.x - R || cx * CS > f.x + R || cz * CS + CS < f.z - R || cz * CS > f.z + R) continue;
    for (const [i, id] of m) {
      const x = cx * CS + (i % CS), z = cz * CS + (Math.floor(i / CS) % CS), y = Math.floor(i / (CS * CS));
      if (Math.abs(x - f.x) <= R && Math.abs(z - f.z) <= R && out.length < 24000) out.push(x, y, z, id);
    }
  }
  return { world: look.planet.id, fx: f.x, fz: f.z, blocks: out, count: out.length / 4 };
};
G.sampleBase = () => ({ world: 'mars', fx: -40, fz: 34, sample: true, name: 'Dash' });
function dashCamp(fx, fz) {
  let y0 = 0; for (let x = fx - 6; x <= fx + 6; x++) for (let z = fz - 6; z <= fz + 6; z++) y0 = Math.max(y0, world.surfaceY(x, z));
  const put = (x, y, z, id) => world.set(x, y, z, id, false);
  for (let x = fx - 6; x <= fx + 6; x++) for (let z = fz - 6; z <= fz + 11; z++) {
    for (let y = world.surfaceY(x, z) + 1; y <= y0; y++) put(x, y, z, B.ROCK);
    put(x, y0, z, Math.abs(x - fx) <= 4 && Math.abs(z - fz) <= 4 ? B.METAL : B.ROCK);
    for (let y = y0 + 1; y <= y0 + 7; y++) put(x, y, z, B.AIR);
  }
  for (let x = fx - 4; x <= fx + 4; x++) for (let z = fz - 4; z <= fz + 4; z++) {
    const edge = Math.abs(x - fx) === 4 || Math.abs(z - fz) === 4;
    for (let y = y0 + 1; y <= y0 + 4; y++) if (edge) put(x, y, z, y === y0 + 2 && (x === fx || z === fz) ? B.WINDOW : (Math.abs(x - fx) === 4 && Math.abs(z - fz) === 4 ? B.CASTLE : B.BRICK));
    put(x, y0 + 5, z, edge ? B.SHIPDARK : B.METAL);
  }
  put(fx, y0 + 1, fz + 4, B.DOOR); put(fx, y0 + 2, fz + 4, B.AIR);
  put(fx - 3, y0 + 1, fz - 3, B.BED); put(fx + 3, y0 + 1, fz - 3, B.BOX); put(fx + 3, y0 + 1, fz + 3, B.FORGE); put(fx - 3, y0 + 1, fz + 3, B.TROPHY);
  put(fx, y0 + 4, fz, B.LAMP); put(fx + 6, y0 + 1, fz + 6, B.FLAG);
  for (const [x, z] of [[fx - 6, fz + 5], [fx - 5, fz + 6], [fx + 5, fz - 6]]) put(x, y0 + 1, z, B.GARDEN_RIPE);
  return y0;
}
function visitBase(b) {
  if (station || inCamp || team || visiting || race.active) { toast('Go back to your own world first.'); return; }
  if (!isPlanet(b.world)) return;
  const back = look.planet.id;
  writeSave(); closePanels(false);
  applyLook(b.world);
  try { localStorage.setItem(LAST_KEY, back); } catch (e) { }
  visiting = { back, name: b.sample ? "Dash's" : b.name === 'You' ? 'Your' : `${b.name || 'A pilot'}'s` };
  SAVE_KEY = 'stranded-visit';
  setupWorld(null, true);
  let y0;
  if (b.sample) y0 = dashCamp(b.fx, b.fz);
  else { const a = b.blocks || []; for (let i = 0; i + 3 < a.length; i += 4) world.set(a[i], a[i + 1], a[i + 2], a[i + 3], false); }
  const sx = b.fx - 2, sz = b.fz + 9;
  Object.assign(player.pos, { x: sx + 0.5, y: (y0 || world.surfaceY(sx, sz)) + 1.2, z: sz + 0.5 });
  if (!y0) player.pos.y = world.surfaceY(sx, sz) + 1;
  player.yaw = Math.atan2(-(b.fx - player.pos.x), -(b.fz - player.pos.z)); player.pitch = -0.15;
  $('visitBar').classList.remove('hide'); $('visitName').textContent = `Visiting ${visiting.name} base`;
  updateChunks(200); renderHotbar(); renderGoal(); resume();
  G.badge('visit');
  banner(`${visiting.name} base`, 'Just looking: nothing can be dug or built here. Press Go home at the top when you are done.');
}
function endVisit() { visiting = null; $('visitBar').classList.add('hide'); }
function leaveVisit() {
  if (!visiting) return;
  const back = visiting.back;
  endVisit();
  applyLook(back); setupWorld(loadSave());
  updateChunks(200); renderHotbar(); renderGoal(); resume();
}
$('visitHome').onclick = () => leaveVisit();
G.visitBase = visitBase;
// ---- Version 39: game feel, more badges and the pilot card, photo mode
G.feel = (k) => !(settings.feel && settings.feel[k] === false);
G.canvas = canvas;
G.badge = (id) => (quests ? quests.badge(id) : false);
G.seasonTier = () => seasonTier();
G.pilotName = () => (profile.pilotName || 'Pilot');
G.suitPicture = () => suitThumb(profile.suit || 'sand');
G.placeName = () => (visiting ? `${visiting.name} base` : station ? 'Space station' : inCamp ? "Friends' camp" : look.planet.name);
G.canPhoto = () => playing && launchT < 0 && !race.active && !gameIsOver;
G.showPilot = (v) => { photoBody = v; };
G.onPhoto = () => G.badge('photo');
G.badgeName = (id) => { const b = BADGES.find(x => x.id === id); return b ? b.name : ''; };
G.badgeTier = (id) => BADGE_TIER[id] || 1;
G.badgeIcon = (id) => BADGE_ICON[BADGE_TIER[id] || 1];
const juice = createJuice(G); G.juice = juice;
const photo = createPhoto(G); G.photo = photo; G.photoOn = () => photo.on;
const badges = createBadges(G); G.badges = badges;
G.onHurt = (d, why) => juice.onHurt(d, why);
killHooks.push((e) => juice.onKill(e), (e) => badges.onKill(e));
frameHooks.push((dt) => { juice.update(dt); badges.update(dt); });
resetHooks.push(() => juice.reset());
const social = createSocial(G); G.social = social;
killHooks.push((e) => social.onKill(e));
frameHooks.push((dt) => social.update(dt));
resetHooks.push(() => social.reset());
const wilds = createWilds(G); G.wilds = wilds;
killHooks.push((e) => wilds.onKill(e));
frameHooks.push((dt) => wilds.update(dt));
resetHooks.push(() => wilds.reset());
statusHooks.push(() => wilds.status());
extraTabs.push({ id: '_wild', label: () => (wilds.open() ? 'Planets' : 'Wild space'), render: (sum, L) => wilds.render(sum, L), show: () => state.won && !inCamp && !team });
G.canFly = (a, b) => canFly(a, b, has);
G.openBook = (tab) => { closePanels(false); bookWorld = tab; openPanel('bookPanel'); };
G.dashCamp = (x, z) => dashCamp(x, z);
// see a planet again after its look changed (the planet maker); light = only its owner changed
G.relandHere = (light) => {
  if (station || visiting || inCamp || team) return;
  if (light) { look.planet = planetById(look.planet.id); renderGoal(); return; }
  writeSave(); applyLook(look.planet.id); setupWorld(loadSave()); updateChunks(200);
  // the ground changed shape: stand on top of it again, next to the ship
  Object.assign(player.pos, { x: -6.5, y: world.surfaceY(-7, 6) + 1, z: 6.5 });
  player.yaw = Math.atan2(-(SHIP_CENTER.x - player.pos.x), -(SHIP_CENTER.z - player.pos.z)); player.pitch = -0.05;
  renderGoal(); renderStatus(); writeSave();
};
extraTabs.push({ id: '_social', label: () => 'Friends', render: (sum, L) => social.render(sum, L), show: () => state.won || inCamp || team });
extraTabs.push({ id: '_yard', label: () => 'Ship builder', render: (sum, L) => shipyard.render(sum, L), show: () => state.won });
extraTabs.push({ id: '_season', label: () => { const n = seasonReady(); return `Season${n ? ` (${n}!)` : ''}`; }, render: (sum, L) => season.render(sum, L) });
extraTabs.push({ id: '_dragons', label: () => 'Dragons', render: (sum, L) => hatchery.render(sum, L) });
extraTabs.push({ id: '_robot', label: () => hasRobot() ? `Buddy${packCount() ? ` (${packCount()})` : ''}` : 'Buddy', render: renderRobot });
function needWords(need, coins) { return [...Object.entries(need).map(([k, n]) => `<span class="${has(k) >= n ? '' : 'need'}">${n} ${ITEMS[k].name}</span>`), coins ? `<span class="${profile.coins >= coins ? '' : 'need'}">${coins} coins</span>` : ''].filter(Boolean).join(', '); }
const canPay = (need, coins) => Object.entries(need).every(([k, n]) => has(k) >= n) && profile.coins >= (coins || 0);
function renderRobot(sum, L) {
  const add = (html, btn, fn, dis) => { const row = document.createElement('div'); row.className = 'quest'; row.innerHTML = `<div>${html}</div><div></div>`; if (btn) { const b = document.createElement('button'); b.textContent = btn; b.disabled = !!dis; b.onclick = () => { fn(); renderBook(); }; row.appendChild(b); } L.appendChild(row); };
  if (!hasRobot()) {
    sum.textContent = 'Buddy is a little helper robot. It digs ore for you, carries what it digs, and guards your home. Build it here, or win wave 20 on any world and it joins you for free.';
    add(`<b>Build Buddy</b><br><small class="sub">Needs ${needWords(ROBOT_BUILD.need, ROBOT_BUILD.coins)}</small>`, 'Build', () => { if (robot.build()) renderStatus(); }, !canPay(ROBOT_BUILD.need, ROBOT_BUILD.coins));
    return;
  }
  const r = robotInfo(), lvl = ROBOT_LEVELS[r.lv], nx = ROBOT_LEVELS[r.lv + 1];
  sum.textContent = `${lvl.name} (level ${r.lv} of 5). ${lvl.note} Pick a job for Buddy below.`;
  for (const [k, j] of Object.entries(ROBOT_JOBS)) add(`<b>${j.name}</b>${r.job === k ? ' ✓' : ''}<br><small class="sub">${j.note}</small>`, r.job === k ? 'On' : 'Pick', () => robot.setJob(k), r.job === k);
  const pk = Object.entries(r.pack).filter(([, n]) => n > 0);
  add(`<b>Buddy's pack</b> ${packCount()} of ${packCap()}<br><small class="sub">${pk.length ? pk.map(([k, n]) => `<img src="${icon(k)}" style="width:18px;vertical-align:middle;image-rendering:pixelated" alt=""> ${n} ${ITEMS[k].name}`).join(', ') : 'Empty. Set Buddy to Dig and it fills up.'}</small>`, 'Take everything', () => { const got = robot.takeAll(); if (got.length) toast(`From Buddy: ${got.join(', ')}`); }, !pk.length);
  if (nx) add(`<b>Upgrade to ${nx.name}</b><br><small class="sub">${nx.note} Needs ${needWords(nx.need, nx.coins)}</small>`, 'Upgrade', () => { if (robot.upgrade()) renderStatus(); }, !canPay(nx.need, nx.coins));
  else add('<b>Buddy is fully upgraded.</b> <small class="sub">Star Buddy is as good as it gets.</small>');
}
const coinIcon = (() => { try { return itemIcon('coin'); } catch (e) { return ''; } })();
const crates = createCrates({ has: (k) => has(k), take: (k, n) => take(k, n), give: (k, n, q) => give(k, n, q), icon: (k) => icon(k), sfx, addPanel: G.addPanel, openPanel: (id) => openPanel(id), closePanels: () => closePanels(), writeSave: () => writeSave(), coinIcon, track: (e) => G.track(e), points: (n) => G.points && G.points(n) });
function renderLand() { land.render($('landCanvas')); $('landSub').textContent = `The ground you have explored on ${look.planet.name}. North is up. Showing ${Math.round(256 / land.zoom)} by ${Math.round(256 / land.zoom)} blocks.`; }

function banner(title, sub) {
  const b = $('banner');
  b.innerHTML = `<div class="bt">${title}</div><div class="bs">${sub || ''}</div>`;
  b.classList.remove('hide'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.add('hide'), Math.min(7000, 3600 + (sub || '').length * 25));
}
function showFall(msg, lost) {
  if (mach.riding()) mach.getOff();
  $('fallMsg').textContent = msg;
  $('fallSub').textContent = lost ? 'Your bag is where you fell. Go back and walk over it to get your things.' : 'You woke up safe.';
  openPanel('fallPanel');
}
function waveReward(r) {
  const top = r.n === LAST_WAVE ? `${DRAGONS[r.world].name} beaten!` : `Wave ${r.n} cleared!`;
  $('rewTitle').textContent = top;
  const left = LAST_WAVE - wavesOn(r.world);
  $('rewBody').innerHTML = `<p class="big">+${r.coins} coins</p><p>${r.got ? 'Chest: ' + r.got : ''}</p>${r.lines.map(l => `<p class="good">${l}</p>`).join('')}
    <p class="sub">${look.planet.name}: wave ${wavesOn(r.world)} of ${LAST_WAVE}${left > 0 ? ` · ${left} to go` : ' · every wave cleared!'}</p>`;
  $('rewNext').classList.toggle('hide', wavesOn(r.world) >= LAST_WAVE || !adv.canStart(wavesOn(r.world) + 1).ok);
  openPanel('rewardPanel');
}
$('rewNext').onclick = () => adv.startWave();
$('rewClose').onclick = () => closePanels();
$('fallOk').onclick = () => {
  if (!gameIsOver) { closePanels(); return; }
  // Hardcore: this world is gone. Start a fresh one and go back to the title screen.
  gameIsOver = false; $('fallOk').textContent = 'Get up';
  landOn(look.planet.id, true);
  renderWorlds(); openPanel('title');
};
function gameOver(why) {
  const id = look.planet.id, st = state.stats, m = Math.floor(st.time / 60);
  const waves = wavesOn(id);
  delete profile.waves[waveKey(id)]; saveProfile();
  try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY + '-map'); } catch (e) { }
  gameIsOver = true; playing = false;
  if (player) player.fly = false;
  $('hud').classList.add('hide'); $('touch').classList.remove('on');
  const how = why === 'air' ? 'You ran out of air' : why === 'food' ? 'You were too hungry to go on' : 'You were knocked out';
  $('fallMsg').textContent = 'Game over';
  $('fallSub').textContent = `${how} on ${look.planet.name}. Hardcore gives you one life, so this world is gone and will start again. You lasted ${m} minute${m === 1 ? '' : 's'}, dug ${st.mined} blocks and beat ${waves} wave${waves === 1 ? '' : 's'}. Your coins and level stay.`;
  $('fallOk').textContent = 'Back to the start';
  sfx.hurt(); openPanel('fallPanel');
}

// ---- Wave beacon
function weaponName(lvl) { return Object.values(ITEMS).find(i => i.weapon === lvl)?.name; }
function renderBeacon() {
  const id = look.planet.id, done = wavesOn(id), n = Math.min(LAST_WAVE, done + 1);
  const st = stageOf(n), c = adv.canStart(n);
  $('beaconTitle').textContent = `${look.planet.name}: wave ${done} of ${LAST_WAVE}`;
  const stages = STAGES.map((s, k) => {
    const cleared = done >= s.to, now = !cleared && n >= s.from;
    return `<div class="stage ${cleared ? 'done' : now ? 'now' : ''}"><b>${k + 1}. ${s.name}</b><span>Waves ${s.from} to ${s.to} · needs a level ${k + 1} weapon (${weaponName(k + 1)})</span><span class="rw">${cleared ? '✔ ' : 'Reward: '}${s.reward}</span></div>`;
  }).join('');
  const bar = `<div class="wbar"><i style="width:${done / LAST_WAVE * 100}%"></i></div>`;
  let next;
  if (done >= LAST_WAVE) next = `<p class="good">You cleared all ${LAST_WAVE} waves and beat the ${DRAGONS[id].name}. You can fight it again for another Dragon scale.</p><button id="waveGo">Fight the ${DRAGONS[id].name} again</button>`;
  else if (adv.wave) next = `<p>A wave is on right now!</p>`;
  else if (!c.ok) next = `<p class="warn">Wave ${n} needs a level ${c.need} weapon: the ${weaponName(c.need)}. Make one at a Forge (place a Forge block, then use it).</p>`;
  else next = `<p>Next: <b>${n === LAST_WAVE ? `the ${DRAGONS[id].name}` : `wave ${n}`}</b>${BIG[n] ? ` · a big ${ENEMIES[BIG[n]].name.toLowerCase()} is coming` : ''}${profile.wish ? ' · Star moth wish: double rewards!' : ''}</p><button id="waveGo">${n === LAST_WAVE ? 'Call the dragon' : `Start wave ${n}`}</button>`;
  $('beaconBody').innerHTML = bar + next + `<p class="sub">Weapon: ${adv.weapon().name} · Shield or armour: ${profile.gear.shield ? ITEMS[profile.gear.shield].name : 'none'} · Health ${Math.ceil(state.hp)}/${MAX_HP}</p><div class="stages">${stages}</div>`;
  const go = $('waveGo'); if (go) go.onclick = () => adv.startWave(done >= LAST_WAVE);
}

// ---- Forge
function renderForge() {
  const list = $('forgeList'); list.innerHTML = '';
  let finalHead = false;
  for (const r of [...FORGE_RECIPES.filter(r => !r.final), ...FORGE_RECIPES.filter(r => r.final)]) {
    if (r.final && !finalHead) { finalHead = true; const h = document.createElement('div'); h.className = 'fhead'; h.innerHTML = `<b>Final mission: make antimatter</b><span>${finalLine()}</span>`; list.appendChild(h); }
    const it = ITEMS[r.out], owned = !r.final && profile.owned[r.out];
    const row = document.createElement('div'); row.className = 'recipe' + (r.legend ? ' legend' : '');
    const needs = Object.entries(r.need).map(([k, n]) => `<span class="${has(k) >= n ? 'have' : 'miss'}">${ITEMS[k].name} ${Math.min(has(k), n)}/${n}</span>`).join(' · ');
    row.innerHTML = `<img src="${icon(r.out)}" alt=""><div><div class="nm">${it.name}${it.dmg ? ` <small>hits ${it.dmg}</small>` : ''}</div><div class="needs">${needs}</div><div class="note">${r.note}</div></div>`;
    const b = document.createElement('button');
    b.textContent = owned ? 'Owned' : 'Make'; b.disabled = owned || !canMake(r);
    b.onclick = () => {
      if (!canMake(r)) return;
      for (const [k, n] of Object.entries(r.need)) take(k, n);
      if (r.final) {
        give(r.out, 1); profile.final = profile.final || {}; profile.final[r.out] = (profile.final[r.out] || 0) + 1;
        saveProfile(); sfx.forge(); renderForge(); writeSave();
        if (r.out === 'antimatter') { banner('Antimatter cell made!', has('antimatter') >= 2 ? 'You have 2 cells. Open the star map (M) and fit the Galaxy drive!' : 'The Galaxy drive needs 2. Make one more.'); bits.burst(player.pos.x - 0.5, player.pos.y + 1, player.pos.z - 0.5, GOLDS); }
        else toast(`Made a ${it.name}!`);
        return;
      }
      profile.owned[r.out] = true;
      if (r.legend && /^Legendary/.test(r.note)) G.track('legend');
      const slot = it.weapon ? 'weapon' : 'shield', lvl = it.weapon || it.shield;
      const cur = profile.gear[slot];
      if (!cur || (ITEMS[cur].weapon || ITEMS[cur].shield) < lvl) profile.gear[slot] = r.out;
      saveProfile(); sfx.forge(); toast(`Made a ${it.name}!`); renderForge(); writeSave();
    };
    row.appendChild(b); list.appendChild(row);
  }
}

// ---- Storage box
let openBox = null;
function renderBox() {
  const key = openBox, box = state.boxes[key] || (state.boxes[key] = {});
  const grid = (el, src, onclick) => {
    el.innerHTML = '';
    const ks = Object.keys(src).filter(k => src[k] > 0);
    if (!ks.length) el.innerHTML = '<p class="sub">Empty</p>';
    for (const k of ks) {
      const s2 = document.createElement('div'); s2.className = 'slot'; s2.title = ITEMS[k].name; s2.style.cursor = 'pointer';
      s2.innerHTML = `<img src="${icon(k)}" alt=""><span class="n">${src[k]}</span>`;
      s2.onclick = () => onclick(k); el.appendChild(s2);
    }
  };
  const bag = {}; for (const k of state.order) if (has(k) && !ITEMS[k].tool) bag[k] = has(k);
  grid($('boxBag'), bag, (k) => { const n = has(k); take(k, n); box[k] = (box[k] || 0) + n; sfx.place(); renderBox(); writeSave(); });
  grid($('boxIn'), box, (k) => { const n = box[k]; delete box[k]; give(k, n, true); sfx.pickup(); renderBox(); writeSave(); });
}

// ---- Trader
const SELL = { gold: 12, salt: 8, glass: 10, gem: 30, crystal: 4, iron: 1, ice: 1 };
const HOME = { salt: 'europa', glass: 'moon', gold: 'proxima' };
const BUY = [['potato', 3, 8], ['beanseed', 3, 8], ['lettuceseed', 2, 10], ['fuelcell', 1, 25], ['gold', 1, 30], ['gem', 1, 70], ['iron', 4, 15], ['crystal', 2, 20], ['ice', 6, 10]];
const sellPrice = (k) => Math.max(1, Math.round(SELL[k] * (HOME[k] ? (HOME[k] === look.planet.id ? 0.7 : 1.4) : 1) * (homeLv >= 3 ? 1.2 : 1)));
function renderShop() {
  $('shopCoins').textContent = `You have ${profile.coins} coins.`;
  const sell = $('shopSell'); sell.innerHTML = '';
  for (const k of Object.keys(SELL)) {
    if (!has(k)) continue;
    const row = document.createElement('div'); row.className = 'recipe';
    row.innerHTML = `<img src="${icon(k)}" alt=""><div><div class="nm">${ITEMS[k].name} × ${has(k)}</div><div class="needs">${sellPrice(k)} coins each${HOME[k] ? (HOME[k] === look.planet.id ? ' (common here)' : ' (rare here: good price)') : ''}</div></div>`;
    const bw = document.createElement('div'); bw.className = 'btns2';
    const b = document.createElement('button'); b.textContent = 'Sell 1';
    b.onclick = () => { G.track('sell'); take(k, 1); profile.coins += sellPrice(k); sfx.coin(); saveProfile(); renderShop(); };
    bw.appendChild(b);
    if (has(k) > 1) { const b2 = document.createElement('button'); b2.textContent = 'Sell all'; b2.onclick = () => { const n = has(k); G.track('sell', n); take(k, n); profile.coins += sellPrice(k) * n; sfx.coin(); saveProfile(); renderShop(); }; bw.appendChild(b2); }
    row.appendChild(bw);
    sell.appendChild(row);
  }
  if (!sell.children.length) sell.innerHTML = '<p class="sub">Nothing to sell. The Trader wants Gold, Salt, Orange glass, Gems and Purple crystal.</p>';
  const buy = $('shopBuy'); buy.innerHTML = '';
  for (const [k, n, price] of BUY) {
    const row = document.createElement('div'); row.className = 'recipe';
    row.innerHTML = `<img src="${icon(k)}" alt=""><div><div class="nm">${ITEMS[k].name}${n > 1 ? ' × ' + n : ''}</div><div class="needs">${price} coins</div></div>`;
    const b = document.createElement('button'); b.textContent = 'Buy'; b.disabled = profile.coins < price;
    b.onclick = () => { if (profile.coins < price) return; profile.coins -= price; give(k, n, true); sfx.coin(); saveProfile(); renderShop(); writeSave(); };
    row.appendChild(b); buy.appendChild(row);
  }
}

// ---- Star map
let mapFromWin = false;
function renderMap() {
  const here = look.planet.id;
  const cv = $('mapCanvas'), x = cv.getContext('2d');
  const Wd = cv.width = 360, Ht = cv.height = 360, cx = Wd / 2, cy = Ht / 2;
  x.fillStyle = '#05030a'; x.fillRect(0, 0, Wd, Ht);
  for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + ((i * 37) % 10) / 20})`; x.fillRect((i * 97) % Wd, (i * 61 + i * i) % Ht, 1, 1); }
  x.strokeStyle = 'rgba(255,215,176,0.15)';
  for (const ly of [5, 50]) { const r = 30 + Math.log10(1 + ly) * 70; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke(); x.fillStyle = 'rgba(255,215,176,0.35)'; x.font = '10px monospace'; x.fillText(`${ly} light years`, cx + 4, cy - r - 3); }
  x.font = '12px monospace';
  for (const [k, st] of Object.entries(STARS)) {
    if (st.wild && !(G.wilds && G.wilds.open())) continue;
    const a = st.ra / 24 * Math.PI * 2 - Math.PI / 2, r = st.ly ? 30 + Math.log10(1 + st.ly) * 70 : 0;
    let px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
    if (st.galaxy) {
      // far, far away: drawn in the corner with a little spiral
      px = Wd - 60; py = Ht - 52;
      for (let i = 0; i < 160; i++) { const t = i / 160 * 3, aa = t * 2 + (i % 2) * Math.PI, rr = 2 + t * 6; x.fillStyle = `rgba(200,210,255,${0.7 - t * 0.2})`; x.fillRect(px + Math.cos(aa) * rr, py + Math.sin(aa) * rr * 0.55, 1, 1); }
      x.strokeStyle = 'rgba(200,210,255,0.35)'; x.setLineDash([3, 4]); x.beginPath(); x.moveTo(cx, cy); x.lineTo(px, py); x.stroke(); x.setLineDash([]);
      if (st.worlds.includes(here)) { x.strokeStyle = '#7be39a'; x.beginPath(); x.arc(px, py, 14, 0, Math.PI * 2); x.stroke(); }
      x.fillStyle = '#d8e0ff'; x.fillText('Andromeda', px - 34, py + 22); x.font = '10px monospace'; x.fillText('2.5 million ly', px - 40, py + 34); x.font = '12px monospace';
      continue;
    }
    const hereStar = st.worlds.includes(here);
    x.fillStyle = k === 'sun' ? '#ffe08a' : '#ff8a5a';
    x.beginPath(); x.arc(px, py, k === 'sun' ? 6 : 4, 0, Math.PI * 2); x.fill();
    if (hereStar) { x.strokeStyle = '#7be39a'; x.beginPath(); x.arc(px, py, 10, 0, Math.PI * 2); x.stroke(); }
    x.fillStyle = '#ffd7b0'; x.fillText(st.name, px + 9, py + 4);
  }
  const list = $('mapList'); list.innerHTML = '';
  for (const id of WORLD_ORDER) {
    const p = planetById(id), c = canFly(here, id, has);
    const st = STARS[starOf(id)];
    const row = document.createElement('div'); row.className = 'recipe' + (id === here ? ' part' : '');
    const dist = st.galaxy ? 'In the Andromeda galaxy, 2.5 million light years away (a made-up world)' : st.ly ? `${st.ly} light years away, at ${st.name}` : 'In our Solar System';
    row.innerHTML = `<div class="dot" style="background:#${worldParams(id).sky.sun.toString(16).padStart(6, '0')}"></div><div><div class="nm">${p.name}${profile.visited[id] ? ' <small class="good">visited</small>' : ''}</div><div class="needs">${dist} · waves ${wavesOn(id)}/${LAST_WAVE}</div><div class="note">${id === here ? 'You are here.' : c.ok ? 'Costs ' + c.why : c.why}</div></div>`;
    const b = document.createElement('button'); b.textContent = id === here ? (mapFromWin ? 'Land here' : 'Here') : 'Fly';
    b.disabled = id === here ? !mapFromWin : !c.ok;
    b.onclick = () => { if (id === here) { landAgain(); return; } flyTo(id); };
    row.appendChild(b); list.appendChild(row);
  }
  if (G.wilds) G.wilds.mapRows(list, here, (id) => flyTo(id));
  $('mapShip').textContent = `${ENGINE_NAMES[profile.ship.engine]} · fuel tank holds ${tankSize()} · you have ${has('fuelcell')} fuel cell${has('fuelcell') === 1 ? '' : 's'} (make them in your bag: 4 ice + 1 purple crystal)`;
  const up = $('mapUp'); up.innerHTML = '';
  for (const u of UPGRADES) {
    if (profile.ship[u.id] >= u.level) continue;
    if (profile.ship[u.id] < u.level - 1) continue;
    const row = document.createElement('div'); row.className = 'recipe';
    const needs = Object.entries(u.need).map(([k, n]) => `<span class="${has(k) >= n ? 'have' : 'miss'}">${ITEMS[k].name} ${Math.min(has(k), n)}/${n}</span>`).join(' · ');
    row.innerHTML = `<img src="${icon(u.id === 'tank' ? 'fueltank' : 'engine')}" alt=""><div><div class="nm">${u.name}</div><div class="needs">${needs}</div><div class="note">${u.note}</div></div>`;
    const b = document.createElement('button'); b.textContent = 'Fit it'; b.disabled = !canMake(u);
    b.onclick = () => { if (!canMake(u)) return; for (const [k, n] of Object.entries(u.need)) take(k, n); profile.ship[u.id] = u.level; saveProfile(); sfx.install(); toast(`${u.name} fitted!`); renderMap(); writeSave(); };
    row.appendChild(b); up.appendChild(row);
  }
  if (!up.children.length) up.innerHTML = '<p class="sub">Your ship has every upgrade.</p>';
}
let travelTo = null;
function flyTo(dest) {
  const f = fuelFor(look.planet.id, dest);
  take('fuelcell', f);
  if (launchT < 0 && !shipMesh) { travelTo = dest; launch(); }
  else travel(dest);
}
function travel(dest) {
  const carry = { inv: state.inv, order: state.order, hotbar: state.hotbar, sel: state.sel };
  state.inv = {}; state.order = []; state.hotbar = Array(9).fill(null);
  if (shipMesh) { scene.remove(shipMesh); shipMesh.geometry.dispose(); shipMesh = null; }
  state.fixed.launch = false; launchT = -1; travelTo = null;
  world.setStructure(shipNow(state.fixed));
  writeSave();
  const p = planetById(dest), st = STARS[starOf(dest)];
  $('travelText').innerHTML = `Flying to <b>${p.name}</b><br><span class="sub">${st.galaxy ? 'The Galaxy drive burns antimatter... 2.5 million light years to the Andromeda galaxy' : st.ly ? st.ly + ' light years' : 'across the Solar System'}</span>`;
  openPanel('travel'); sfx.warp(!!st.galaxy);
  setTimeout(() => {
    if (station) { scene.remove(planetBelow); }
    if (visiting) endVisit();
    applyLook(dest);
    const save = loadSave();
    setupWorld(save, !save);
    for (const k of carry.order) if (carry.inv[k]) { state.inv[k] = (state.inv[k] || 0) + carry.inv[k]; if (!state.order.includes(k)) state.order.push(k); }
    carry.hotbar.forEach((k, i) => { if (k && !state.hotbar.includes(k)) { const j = state.hotbar[i] ? state.hotbar.indexOf(null) : i; if (j >= 0) state.hotbar[j] = k; } });
    Object.assign(player.pos, { x: -6.5, y: world.surfaceY(-7, 6) + 1, z: 6.5 });
    player.yaw = Math.atan2(-(SHIP_CENTER.x - player.pos.x), -(SHIP_CENTER.z - player.pos.z)); player.pitch = -0.1;
    renderHotbar(); renderGoal(); writeSave();
    if (p.galaxy && !profile.galaxyDone) {
      profile.galaxyDone = Date.now(); profile.coins += 3000; saveProfile(); renderStatus();
      setTimeout(() => { banner('You left the Milky Way!', 'Final mission complete. You crossed 2.5 million light years to the Andromeda galaxy. +3000 coins and the Star traveller suit. Three new worlds to explore.'); sfx.win(); bits.burst(player.pos.x - 0.5, player.pos.y + 1, player.pos.z - 0.5, GOLDS); }, 1800);
      unlockSuit('star', 'You reached another galaxy.');
    }
    updateChunks(200);
    closePanels();
    if (!(G.wilds && G.wilds.arrived(p, !save))) banner(`Welcome to ${p.name}`, p.blurb);
    playMusic(p.id);
    sfx.arrive();
  }, 2200);
}
$('mapClose').onclick = () => { if (mapFromWin) { landAgain(); } else closePanels(); };


// ---- Mining rigs
let openRig = null;
function renderRig() {
  const [x, y, z] = openRig, r = rigAt(look.planet.id, x, y, z);
  if (!r) { $('rigBody').innerHTML = '<p class="sub">This rig is not set up. Pick it up and place it again.</p>'; return; }
  accrue(r); saveProfile();
  const held = Object.values(r.store).reduce((a, b) => a + b, 0);
  const next = Math.ceil(nextFindIn(r) / 1000), boost = boostLeft();
  const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const items = Object.entries(r.store).filter(([, n]) => n > 0);
  const lucky = Math.max(0, FIRST_LUCKY - (r.count || 0));
  const slot = (k, n, extra = '') => `<div class="slot ${ITEMS[k].tier || ''} ${extra}" title="${ITEMS[k].name}"><img src="${icon(k)}" alt="">${n != null ? `<span class="n">${n}</span>` : ''}</div>`;
  $('rigBody').innerHTML = `<p>Digs: ${Object.keys(r.ores).map(k => ITEMS[k].name).join(', ')}, and now and then a Gem.</p>
    <div class="treasure"><b>Rig treasures</b> <span class="sub">Only rigs find these. Not by mining, not in chests, not at the Trader.</span>
      <div class="inv">${RIG_TREASURE.map(([k]) => `<div class="tcell">${slot(k, null, profile.book.rigs && profile.book.rigs[k] ? '' : 'unseen')}<small>${profile.book.rigs && profile.book.rigs[k] ? ITEMS[k].name : '?'}<br><i>${ITEMS[k].tier === 'legend' ? 'Legendary' : 'Super rare'}</i></small></div>`).join('')}</div>
      ${lucky ? `<p class="lucky">New rig luck: the next ${lucky} finds are 5 times as likely to be treasure!</p>` : ''}</div>
    <p class="sub">One find every ${boost ? `<b class="boost">${Math.round(RIG_MINUTES * 60 * 0.2)} seconds</b> (boosted by an ad)` : `${RIG_MINUTES} minutes`}, even when you are away. Holds up to ${RIG_CAP}. ${held >= RIG_CAP ? '<span class="warn">Full! Empty it to keep digging.</span>' : `Next find in ${mmss(next)}.`}</p>
    <div class="inv">${items.length ? items.map(([k, n]) => slot(k, n)).join('') : '<p class="sub" style="grid-column:1/-1">Nothing yet.</p>'}</div>`;
  $('rigTake').disabled = !items.length;
  $('rigTake').onclick = () => {
    const tre = items.filter(([k]) => ITEMS[k].tier);
    G.track('rig'); if (tre.some(([k]) => ITEMS[k].tier === 'legend')) G.track('treasure');
    for (const [k, n] of items) give(k, n, true);
    for (const [k] of tre) note('rigs', k);
    r.store = {}; markSeen(); sfx.pickup();
    if (tre.length) { sfx.cleared(); banner('Rig treasure!', tre.map(([k, n]) => `${n} ${ITEMS[k].name}`).join(', ') + '. Take them to the Forge.'); }
    else toast('You emptied the rig.');
    renderRig(); writeSave();
  };
  const ad = $('rigAd'), left = adsLeft();
  ad.disabled = !left;
  ad.innerHTML = boost ? `Boost on for ${mmss(Math.ceil(boost / 1000))}. Watch another ad to add ${AD_HOURS} hour (${left} left today)` : `Watch an ad: 80% less waiting for ${AD_HOURS} hour (${left} left today)`;
  ad.onclick = () => showAd();
}
// Stand-in ad: a short countdown. When the game is hosted this calls a real ad network.
let adTimer = null;
function showAd() {
  if (!adsLeft()) return;
  const el = $('adPanel'); el.classList.remove('hide');
  let n = params.has('fastad') ? 1 : 15;
  const tick = () => {
    $('adCount').textContent = n;
    if (n-- <= 0) {
      clearInterval(adTimer); el.classList.add('hide');
      if (adBoost()) { sfx.coin(); banner('Rigs boosted!', `All your rigs dig 5 times as fast for the next ${AD_HOURS} hour.`); }
      renderRig();
    }
  };
  clearInterval(adTimer); tick(); adTimer = setInterval(tick, 1000);
}
$('adSkip').onclick = () => { clearInterval(adTimer); $('adPanel').classList.add('hide'); };
function rigSummary(got) { return Object.entries(got).map(([k, n]) => `${n} ${ITEMS[k].name}`).join(', '); }
function renderRigSlots() {
  const used = rigCount(), slots = rigSlots();
  const el = document.createElement('div'); el.className = 'recipe part';
  el.innerHTML = `<img src="${icon('rig')}" alt=""><div><div class="nm">Mining rigs: ${used} of ${slots} slots used</div><div class="note">The first ${FREE_RIGS} are free. Each extra slot costs ${RIG_SLOT_COINS} coins. You have ${profile.coins}.</div></div>`;
  const b = document.createElement('button'); b.textContent = `Unlock a slot`; b.disabled = profile.coins < RIG_SLOT_COINS;
  b.onclick = () => { if (profile.coins < RIG_SLOT_COINS) return; profile.coins -= RIG_SLOT_COINS; profile.rigSlots = (profile.rigSlots || 0) + 1; saveProfile(); sfx.coin(); toast('New rig slot unlocked!'); renderBag(); };
  el.appendChild(b);
  return el;
}
setInterval(() => { if (playing) { accrueAll(); } }, 30000);

// ---- Build panel: colourful blocks and whole-building plans
let buildTab = 'blocks', buildPick = {}, planPick = {}, lastBuild = null;
function recipeRow(r, label) {
  const row = document.createElement('div'); row.className = 'recipe';
  const needs = Object.entries(r.need).map(([k, n]) => `<span class="${has(k) >= n ? 'have' : 'miss'}">${ITEMS[k].name} ${Math.min(has(k), n)}/${n}</span>`).join(' · ');
  row.innerHTML = `<img src="${icon(r.out)}" alt=""><div><div class="nm">${label || ITEMS[r.out].name} × ${r.n}</div><div class="needs">${needs}</div><div class="note">${r.note}${has(r.out) ? ` You have ${has(r.out)}.` : ''}</div></div>`;
  const b = document.createElement('button'); b.textContent = 'Make'; b.disabled = !canMake(r);
  b.onclick = () => { make(r); renderBuild(); };
  row.appendChild(b);
  return row;
}
function chips(colours, cur, onpick) {
  const d = document.createElement('div'); d.className = 'chips';
  for (const c of colours) {
    const b = document.createElement('button'); b.className = 'chip' + (c === cur ? ' on' : ''); b.title = COLOUR[c].name;
    b.style.background = COLOUR[c].hex; b.onclick = () => onpick(c); d.appendChild(b);
  }
  return d;
}
// where a plan goes: in front of you, facing the way you look
function planCells(plan, colour) {
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
  const f = Math.abs(fx) > Math.abs(fz) ? [Math.sign(fx), 0] : [0, Math.sign(fz)];
  const r = [-f[1], f[0]];
  const px = Math.floor(player.pos.x), pz = Math.floor(player.pos.z);
  const sx = px + f[0] * 3, sz = pz + f[1] * 3;
  const gy = world.surfaceY(sx, sz) + 1;
  const half = Math.floor(plan.w / 2);
  return planBlocks(plan, colour).map(([x, y, z, it]) => [sx + r[0] * (x - half) + f[0] * z, gy + y, sz + r[1] * (x - half) + f[1] * z, it]);
}
function planNeed(cells) {
  const need = {};
  for (const [x, y, z, it] of cells) if (y < H && world.get(x, y, z) === B.AIR) need[it] = (need[it] || 0) + 1;
  return need;
}
// make whatever blocks are missing from what you carry, if you can. Returns the crafts or null.
function planCrafts(need) {
  const inv = { ...state.inv }, crafts = [];
  const want = (it, n, depth) => {
    const short = n - (inv[it] || 0);
    if (short <= 0) { inv[it] -= n; return true; }
    const r = depth < 3 && recipeFor(it);
    if (!r) return false;
    const times = Math.ceil(short / r.n);
    for (const [k, m] of Object.entries(r.need)) if (!want(k, m * times, depth + 1)) return false;
    inv[it] = (inv[it] || 0) + times * r.n - n;
    crafts.push([r, times]);
    return true;
  };
  for (const [it, n] of Object.entries(need)) if (!want(it, n, 0)) return null;
  return crafts;
}
function buildPlan(plan, colour, craft) {
  const cells = planCells(plan, colour), need = planNeed(cells);
  if (craft) {
    const crafts = planCrafts(need);
    if (!crafts) { sfx.deny(); toast('Not enough to make the missing blocks.'); return; }
    for (const [r, times] of crafts) for (let i = 0; i < times; i++) { for (const [k, n] of Object.entries(r.need)) take(k, n); give(r.out, r.n, true); }
  }
  if (!Object.entries(need).every(([k, n]) => has(k) >= n)) { sfx.deny(); toast('You do not have all the blocks yet.'); return; }
  const placed = [];
  const p = player.pos, baseY = Math.min(...cells.map(c => c[1]));
  for (const [x, y, z, it] of cells) {
    if (y >= H || world.get(x, y, z) !== B.AIR) continue;
    if (x + 1 > p.x - PW && x < p.x + PW && y + 1 > p.y && y < p.y + PH && z + 1 > p.z - PW && z < p.z + PW) continue;
    world.set(x, y, z, ITEMS[it].block); take(it, 1); placed.push([x, y, z, it]);
    // a free rock base where the ground dips
    if (y === baseY) for (let yy = y - 1; yy > y - 5 && world.get(x, yy, z) === B.AIR; yy--) world.set(x, yy, z, B.ROCK);
  }
  lastBuild = { world: look.planet.id, placed };
  G.track('build'); if (plan.id === 'tower') G.track('castle');
  note(look.planet.id, 'plan-' + plan.id);
  sfx.install(); writeSave(); renderHotbar();
  closePanels();
  banner(`${plan.name} built!`, `${placed.length} blocks placed. Open Build again to undo it.`);
}
function undoBuild() {
  if (!lastBuild || lastBuild.world !== look.planet.id) return;
  let n = 0;
  for (const [x, y, z, it] of lastBuild.placed) if (world.get(x, y, z) === ITEMS[it].block || (it === 'door' && world.get(x, y, z) === B.DOOR_OPEN) || (it === 'gate' && world.get(x, y, z) === B.GATE_OPEN)) { world.set(x, y, z, B.AIR); give(it, 1, true); n++; }
  lastBuild = null; sfx.pickup(); writeSave(); toast(`Took back ${n} blocks.`); renderBuild();
}
function renderBuild() {
  $('buildTabs').innerHTML = [['blocks', 'Colourful blocks'], ['castle', 'Castle and house blocks'], ['plans', 'Build plans']].map(([k, n]) => `<button class="${k === buildTab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('');
  $('buildTabs').querySelectorAll('button').forEach(b => b.onclick = () => { buildTab = b.dataset.t; renderBuild(); });
  const list = $('buildList'); list.innerHTML = '';
  if (buildTab === 'blocks') {
    for (const f of FAMILIES) {
      const items = FAMILY_ITEMS[f.id], c = buildPick[f.id] || items[0][0], it = items.find(([k]) => k === c)[1];
      const box = document.createElement('div'); box.className = 'family';
      box.appendChild(chips(items.map(([k]) => k), c, (k) => { buildPick[f.id] = k; renderBuild(); }));
      box.appendChild(recipeRow({ out: it, ...BUILD_COST[f.id] }));
      list.appendChild(box);
    }
  } else if (buildTab === 'castle') {
    for (const r of BUILD_RECIPES) list.appendChild(recipeRow(r));
  } else {
    if (lastBuild && lastBuild.world === look.planet.id) {
      const u = document.createElement('button'); u.className = 'undo'; u.textContent = `Undo the last build (get ${lastBuild.placed.length} blocks back)`; u.onclick = undoBuild; list.appendChild(u);
    }
    for (const plan of PLANS) {
      const c = planPick[plan.id] || plan.colours[0];
      const cells = planCells(plan, c), need = planNeed(cells);
      const ok = Object.entries(need).every(([k, n]) => has(k) >= n), canCraft = !ok && !!planCrafts(need);
      const box = document.createElement('div'); box.className = 'plan';
      box.innerHTML = `<div class="nm">${plan.name}</div><div class="note">${plan.note} Pick the colour of the ${plan.picks}:</div>`;
      box.appendChild(chips(plan.colours, c, (k) => { planPick[plan.id] = k; renderBuild(); }));
      const nd = document.createElement('div'); nd.className = 'needs';
      nd.innerHTML = Object.entries(need).map(([k, n]) => `<span class="${has(k) >= n ? 'have' : 'miss'}">${ITEMS[k].name} ${Math.min(has(k), n)}/${n}</span>`).join(' · ');
      box.appendChild(nd);
      const btns = document.createElement('div'); btns.className = 'rigbtns';
      const b1 = document.createElement('button'); b1.textContent = 'Build it in front of me'; b1.disabled = !ok; b1.onclick = () => buildPlan(plan, c, false);
      const b2 = document.createElement('button'); b2.textContent = 'Make the missing blocks and build'; b2.disabled = !canCraft; b2.onclick = () => buildPlan(plan, c, true);
      btns.append(b1, b2); box.appendChild(btns);
      list.appendChild(box);
    }
  }
}

// ---- Home
function homeName() { return (state.flag && state.flag.name) || 'Your home'; }
function checkHome() {
  if (!state.flag) { homeLv = 0; return null; }
  const c = comfort(world, state.flag), lv = levelOf(c.score);
  homeLv = lv;
  const best = state.homeBest || 0;
  if (lv > best) {
    state.homeBest = lv;
    const L = LEVELS[lv];
    profile.coins += L.coins;
    if (lv >= 4 && !profile.homeSlot) profile.homeSlot = true;
    note(look.planet.id, 'home' + lv);
    saveProfile(); writeSave(); sfx.cleared();
    banner(`${homeName()} is now a ${L.name}!`, `+${L.coins} coins. ${L.perk}`);
  }
  return c;
}
function renderHome() {
  const c = checkHome() || { score: 0, rows: [] }, lv = homeLv, L = LEVELS[lv], N = LEVELS[lv + 1];
  $('homeName').value = state.flag ? state.flag.name || '' : '';
  $('homeName').onchange = $('homeName').oninput = () => { if (state.flag) { state.flag.name = $('homeName').value.slice(0, 24); writeSave(); } };
  const pct = N ? Math.min(100, (c.score - L.at) / (N.at - L.at) * 100) : 100;
  $('homeLevel').innerHTML = `<div class="hl"><b>${L.name}</b> · cosy points ${c.score}${N ? ` · ${N.at - c.score} more for ${N.name}` : ' · top level!'}</div><div class="bar homebar"><i style="width:${pct}%"></i></div>`;
  $('homePerks').innerHTML = LEVELS.map((P, i) => `<div class="perk ${i <= lv ? 'on' : ''}"><b>${P.name}</b> <small>${P.at} points</small><span>${P.perk}</span></div>`).join('');
  $('homeCosy').innerHTML = c.rows.map(r => `<div class="cosy ${r.pts ? 'got' : ''}"><span>${r.name}</span><span>${r.pts}/${r.max}</span></div>`).join('');
  const ready = giftReady(), g = profile.gift;
  const gb = $('homeGift');
  gb.disabled = !ready;
  gb.textContent = ready ? `Open today's gift${g && g.streak ? ` (day ${g.streak + 1} in a row?)` : ''}` : `Gift opened today. Come back tomorrow${g ? ` (${g.streak} day${g.streak > 1 ? 's' : ''} in a row)` : ''}`;
  gb.onclick = () => {
    if (!giftReady()) return;
    const r = claimGift(lv);
    for (const [k, n] of Object.entries(r.items)) give(k, n, true);
    sfx.cleared(); writeSave();
    banner(`Daily gift: day ${r.streak} in a row!`, `+${r.coins} coins, ${Object.entries(r.items).map(([k, n]) => `${n} ${ITEMS[k].name}`).join(', ')}`);
    renderHome();
  };
}
let homeT = 0;
function updateHome(dt) {
  homeT -= dt;
  if (homeT > 0) return;
  homeT = 3;
  if (updateGardens(world, state, homeLv)) {}
  if (state.flag) checkHome();
  quests.check(state);
}

// ---- small pictures of each suit, drawn once
const suitThumbs = {};
let thumbR = null;
function suitThumb(k) {
  if (suitThumbs[k]) return suitThumbs[k];
  try {
    if (!thumbR) { thumbR = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true }); thumbR.setSize(72, 90); thumbR.outputColorSpace = THREE.SRGBColorSpace; }
    const sc = new THREE.Scene(); sc.add(new THREE.AmbientLight(0xffffff, 1.6)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(1, 2, 2); sc.add(dl);
    const m = makePilot(k); m.rotation.y = 0.5; sc.add(m);
    const cam = new THREE.PerspectiveCamera(30, 72 / 90, 0.1, 20); cam.position.set(0, 1.15, 3.4); cam.lookAt(0, 1.0, 0);
    thumbR.render(sc, cam);
    suitThumbs[k] = thumbR.domElement.toDataURL();
    m.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  } catch (e) { suitThumbs[k] = ''; }
  return suitThumbs[k];
}
// ---- Collection book
let bookWorld = null;
function renderBook() {
  const ids = WORLD_ORDER.filter(id => profile.visited[id]);
  if (!bookWorld || (!ids.includes(bookWorld) && bookWorld[0] !== '_')) bookWorld = '_quests';
  const dq = dailyQuests(), wk = weeklyJobs(), ready = dq.quests.filter(q => q.have >= q.need && !q.claimed).length + wk.quests.filter(q => q.have >= q.need && !q.claimed).length + (streakInfo().ready ? 1 : 0);
  const xt = extraTabs.filter(x => !x.show || x.show());
  $('bookTabs').innerHTML = [['_quests', `Jobs${ready ? ` (${ready}!)` : ''}`], ...xt.map(x => [x.id, x.label()]), ['_final', profile.galaxyDone ? 'Final mission ✓' : 'Final mission'], ['_badges', 'Badges'], ['_shop', 'Shop'], ['_pets', 'Pets'], ['_looks', 'Looks'], ['_treasures', `Treasures (${treasures ? treasures.total() : 0}/${ALL_COUNT})`], ...ids.map(id => [id, planetById(id).name])]
    .map(([id, n]) => `<button class="${id === bookWorld ? 'on' : ''}" data-w="${id}">${n}</button>`).join('');
  $('bookTabs').querySelectorAll('button').forEach(b => b.onclick = () => { bookWorld = b.dataset.w; renderBook(); });
  const xtab = xt.find(x => x.id === bookWorld);
  if (xtab) { $('bookList').innerHTML = ''; xtab.render($('bookSum'), $('bookList')); return; }
  if (bookWorld === '_quests') {
    $('bookSum').textContent = `Come back every day for a bigger gift. Three new daily jobs every day, three big weekly jobs every Monday. You have ${profile.coins} coins.`;
    const L = $('bookList'); L.innerHTML = '';
    // daily visit streak
    const st = streakInfo();
    const head = (t) => { const h = document.createElement('h3'); h.className = 'jobHead'; h.textContent = t; L.appendChild(h); };
    head(`Daily visit: ${st.ready ? `day ${st.next} is ready!` : `day ${st.n} in a row`}${st.best > 1 ? ` · best ${st.best}` : ''}`);
    const cal = document.createElement('div'); cal.className = 'streak';
    const base = Math.floor(((st.ready ? st.next : st.n) - 1) / 7) * 7;
    for (let d = 1; d <= 7; d++) {
      const n = base + d, g = streakGift(n), got = n <= st.n && !(st.ready && n >= st.next) || (!st.ready && n <= st.n), now = st.ready && n === st.next;
      const c = document.createElement('div'); c.className = 'sday' + (got ? ' got' : '') + (now ? ' now' : '') + (d === 7 ? ' big' : '');
      c.innerHTML = `<b>Day ${n}</b><span>${g.coins} coins</span>${Object.entries(g.items).map(([k, v]) => `<span><img src="${icon(k)}" alt="">${v}</span>`).join('')}`;
      cal.appendChild(c);
    }
    L.appendChild(cal);
    if (st.ready) { const b = document.createElement('button'); b.textContent = `Open day ${st.next} gift`; b.className = 'jobClaim'; b.onclick = () => { const r = quests.claimStreak(); if (r) { banner(`Daily visit: day ${r.n}!`, `+${r.coins} coins${Object.keys(r.items).length ? ', ' + Object.entries(r.items).map(([k, n]) => `${n} ${ITEMS[k].name}`).join(', ') : ''}. Come back tomorrow for more.`); writeSave(); } renderBook(); }; L.appendChild(b); }
    else { const p = document.createElement('p'); p.className = 'sub'; p.textContent = 'Come back tomorrow to keep your streak. Miss a day and it starts again at day 1.'; L.appendChild(p); }
    const rows = (list, weekly) => list.quests.forEach((q, i) => {
      const row = document.createElement('div'); row.className = 'quest' + (q.claimed ? ' done' : '');
      row.innerHTML = `<div>${questText(q, weekly)} <small class="sub">${questCoins(q, weekly)} coins${weekly ? ' + a Gem' : ''}</small></div><div class="qbar"><i style="width:${q.have / q.need * 100}%"></i></div>`;
      const btn = document.createElement('button'); btn.textContent = q.claimed ? 'Done' : q.have >= q.need ? 'Claim' : `${q.have}/${q.need}`;
      btn.disabled = q.claimed || q.have < q.need; btn.onclick = () => { if (weekly) quests.claimWeek(i); else quests.claim(i); renderBook(); };
      row.appendChild(btn); L.appendChild(row);
    });
    head('Daily jobs · all three: +100 coins, a Gem and a Fuel cell');
    rows(dq, false);
    const left = weekEndsIn(), dd = Math.floor(left / 86400000), hh = Math.floor(left / 3600000) % 24;
    head(`Weekly jobs · new ones in ${dd ? `${dd} day${dd > 1 ? 's' : ''} ` : ''}${hh} hour${hh === 1 ? '' : 's'} · all three: +400 coins, 2 Gems, a Lucky crate`);
    rows(wk, true);
    const cr = document.createElement('div'); cr.className = 'quest';
    cr.innerHTML = `<div><img src="${icon('crate')}" style="width:24px;vertical-align:middle;image-rendering:pixelated" alt=""> Lucky crates: ${has('crate')}</div><div></div>`;
    const ob = document.createElement('button'); ob.textContent = 'Open crates'; ob.onclick = () => crates.open(); cr.appendChild(ob); L.appendChild(cr);
    return;
  }
  if (bookWorld === '_shop') {
    profile.ups = profile.ups || {};
    $('bookSum').textContent = `Spend your coins on upgrades. Win waves, clear imp camps and finish daily quests for more. You have ${profile.coins} coins.`;
    $('bookList').innerHTML = '';
    const lvl = (k) => profile.ups[k] || 0;
    const wLvl = profile.gear.weapon ? ITEMS[profile.gear.weapon].weapon : 0;
    const nextW = [['club', 40], ['sword', 150], ['csword', 450], ['spear', 1000], ['blade', 2200]].find(([k]) => ITEMS[k].weapon > wLvl);
    const rows = [];
    if (nextW) rows.push({ name: ITEMS[nextW[0]].name, note: `Weapon level ${ITEMS[nextW[0]].weapon}: hits for ${ITEMS[nextW[0]].dmg}. Opens waves up to ${ITEMS[nextW[0]].weapon * 10}.`, cost: nextW[1], buy: () => { profile.gear.weapon = nextW[0]; } });
    const step = (k, name, note, costs, max) => { const l = lvl(k); rows.push({ name: `${name} ${l < max ? l + 1 : l}/${max}`, note, cost: l < max ? costs[l] : null, buy: () => { profile.ups[k] = l + 1; } }); };
    step('dmg', 'Sharper weapon', '+12% damage with any weapon, each level.', [120, 300, 650, 1300, 2600], 5);
    step('armor', 'Tougher suit', 'Take 8% less damage, each level.', [120, 300, 650, 1300, 2600], 5);
    step('dig', 'Faster digging', 'Dig 20% faster, each level.', [100, 260, 600], 3);
    const sh = profile.ship;
    if (sh.tank < 2) rows.push({ name: 'Bigger fuel tank (ship)', note: 'Holds 6 fuel cells. Needed for the far stars.', cost: 700, buy: () => { sh.tank = 2; } });
    if (sh.engine < 2) rows.push({ name: 'Strong engine (ship)', note: 'Reach Proxima b. (Or make it with a Dragon scale.)', cost: 1500, buy: () => { sh.engine = 2; } });
    else if (sh.engine < 3) rows.push({ name: 'Star engine (ship)', note: 'Reach TRAPPIST-1e and LHS 1140 b.', cost: 3500, buy: () => { sh.engine = 3; } });
    rows.push({ name: '3 Fuel cells', note: 'Fuel for flying between worlds.', cost: 90, buy: () => { give('fuelcell', 3, true); } });
    rows.push({ name: 'Gem', note: 'Rare and shiny. The Trader pays well, and some upgrades need it.', cost: 150, buy: () => { give('gem', 1, true); } });
    rows.push({ name: 'Lucky crate', note: 'Spin for a prize. Everything inside can also be won by playing.', cost: CRATE_COINS, buy: () => { give('crate', 1, true); setTimeout(() => crates.open(), 50); } });
    for (const r of rows) {
      const row = document.createElement('div'); row.className = 'quest' + (r.cost == null ? ' done' : '');
      row.innerHTML = `<div>${r.name} <small class="sub">${r.note}</small></div><div><small class="sub">${r.cost == null ? 'Maxed' : r.cost + ' coins'}</small></div>`;
      const btn = document.createElement('button'); btn.textContent = r.cost == null ? 'Done' : 'Buy';
      btn.disabled = r.cost == null || profile.coins < r.cost;
      btn.onclick = () => { if (profile.coins < r.cost) return; profile.coins -= r.cost; r.buy(); saveProfile(); writeSave(); sfx.coin(); toast(`Bought: ${r.name.replace(/ \d+\/\d+$/, '')}!`); renderStatus(); renderGoal(); renderBook(); };
      row.appendChild(btn); $('bookList').appendChild(row);
    }
    return;
  }
  if (bookWorld === '_looks') {
    profile.owned = profile.owned || {};
    const gems = has('gem');
    $('bookSum').textContent = `Pick how you look. Others see your suit in the Friends' camp and in races. Press Y to switch between seeing your pilot and looking through your eyes. You have ${profile.coins} coins and ${gems} Gems.`;
    $('bookList').innerHTML = '';
    const how = (c) => typeof c === 'number' ? `${c} coins` : c.gems ? `${c.gems} Gems` : c.set ? `Find all treasures on ${planetById(c.set).name}` : c.all ? 'Find every treasure on every world' : c.galaxy ? 'Finish the final mission' : 'Beat a dragon';
    const rows = [
      ...Object.entries(LOOKS.suit).map(([k, c]) => ['suit', k, `${SUITS[k].name} suit`, c]),
      ...(profile.rover ? Object.entries(LOOKS.rover).map(([k, c]) => ['rover', k, `${{ sun: 'Sun', sea: 'Sea', berry: 'Berry' }[k]} Rover`, c]) : []),
    ];
    for (const [kind, k, name, cost] of rows) {
      const key = kind + '_' + k, own = cost === 0 || profile.owned[key];
      const buyable = typeof cost === 'number' || cost.gems;
      const can = typeof cost === 'number' ? profile.coins >= cost : cost.gems ? gems >= cost.gems : false;
      const on = kind === 'suit' ? (profile.suit || 'sand') === k : (profile.roverLook || 'sun') === k;
      const row = document.createElement('div'); row.className = 'quest look' + (on ? ' done' : '') + (!own && !buyable ? ' locked' : '');
      const pic = kind === 'suit' ? `<img class="suitpic" src="${suitThumb(k)}" alt="">` : `<i class="swatch" style="background:${{ sun: '#e8b23c', sea: '#4e9690', berry: '#8a3a6e' }[k]}"></i>`;
      const tag = kind === 'suit' && typeof cost === 'object' ? (cost.gems ? '<span class="rar rare">Rare</span>' : '<span class="rar epic">Reward</span>') : '';
      row.innerHTML = `${pic}<div>${name} ${tag}<br><small class="sub">${on ? 'Wearing it' : own ? 'Yours' : how(cost)}</small></div>`;
      const btn = document.createElement('button');
      btn.textContent = on ? 'On' : own ? 'Use' : buyable ? 'Buy' : 'Locked';
      btn.disabled = on || (!own && !can);
      btn.onclick = () => {
        if (!own) { if (typeof cost === 'number') profile.coins -= cost; else take('gem', cost.gems); profile.owned[key] = 1; sfx.coin(); renderStatus(); renderHotbar(); }
        if (kind === 'suit') profile.suit = k; else profile.roverLook = k;
        saveProfile(); toast(`${name} on!`); renderBook();
      };
      row.appendChild(btn); $('bookList').appendChild(row);
    }
    return;
  }
  if (bookWorld === '_final') {
    const st = finalSteps(), n = st.filter(x => x.done).length;
    $('bookSum').innerHTML = `<b>Leave our galaxy.</b> Antimatter is the strongest fuel there is: a tiny bit holds more power than a whole tank. Mine special minerals on different worlds, forge them into parts at a Forge, and build 2 Antimatter cells. They power the Galaxy drive, which can cross 2.5 million light years to the Andromeda galaxy, with new stars and three new worlds. ${n} of ${st.length} steps done.`;
    $('bookList').innerHTML = '';
    st.forEach((x, i) => {
      const row = document.createElement('div'); row.className = 'quest fin' + (x.done ? ' done' : '');
      const ic = ITEMS[x.k] ? `<img class="fic" src="${icon(x.k)}" alt="">` : `<i class="swatch" style="background:${x.k === 'fly' ? '#8a9cff' : '#e8b23c'}"></i>`;
      row.innerHTML = `${ic}<div>${i + 1}. ${x.head} <small class="sub">(${x.where})</small><br><small class="sub">${x.done ? 'Done!' : x.text}</small></div>`;
      $('bookList').appendChild(row);
    });
    return;
  }
  if (bookWorld === '_treasures') {
    $('bookSum').textContent = `You have found ${treasures.total()} of ${ALL_COUNT} treasures. Dig, open old supply boxes, and walk to sparkles on the ground. Find a whole world's set to win a suit.`;
    $('bookList').innerHTML = '';
    for (const w of WORLD_ORDER) {
      const T = TREASURES[w]; if (!T) continue;
      const been = profile.visited[w], n = treasures.count(w);
      const sec = document.createElement('div'); sec.className = 'tset';
      const hint = (t) => t.where === 'dig' ? 'Hidden when you dig' : t.where === 'box' ? 'In an old supply box' : 'A sparkle on the ground';
      sec.innerHTML = `<div class="thead"><b>${planetById(w).name}</b> <span>${n} of ${T.list.length}</span><span class="tprize"><img class="suitpic sm" src="${suitThumb(T.suit)}" alt="">${n === T.list.length ? 'Won: ' : 'Prize: '}${SUITS[T.suit].name} suit</span></div>`
        + `<div class="tgrid">${T.list.map(t => { const got = treasures.have(t.id); return `<div class="titem${got ? ' got' : ''}" title="${got ? t.fact.replace(/"/g, '') : ''}"><img src="${treasureIcon(t.id, got)}" alt=""><div>${got ? t.name : '???'}</div><small>${got ? '' : been ? hint(t) : 'Visit to look'}</small></div>`; }).join('')}</div>`;
      $('bookList').appendChild(sec);
    }
    return;
  }
  if (bookWorld === '_pets') {
    const have = caughtPets();
    $('bookSum').textContent = have.length ? `Catch a friendly find once and it can come with you as a pet. It follows you and brings a present every few minutes.${profile.pet ? ` Next present in about ${pets.nextIn()} min.` : ''}`
      : 'Catch a friendly find (walk into one) and it can come with you as a pet. Pets follow you and bring presents.';
    $('bookList').innerHTML = '';
    for (const k of Object.keys(FINDS)) {
      const got = have.includes(k), g = PET_GIFTS[k], on = profile.pet === k;
      const row = document.createElement('div'); row.className = 'quest' + (on ? ' done' : '');
      row.innerHTML = `<div>${got ? FINDS[k].name : '???'} <small class="sub">${got ? `${g.text} every ${Math.round(g.every / 60)} min` : 'Not caught yet'}</small></div><div></div>`;
      const btn = document.createElement('button'); btn.textContent = on ? 'Send home' : 'Take along'; btn.disabled = !got;
      btn.onclick = () => { pets.choose(on ? null : k); if (!on) { toast(`Your ${FINDS[k].name} is coming with you!`); quests.badge('pet'); } renderBook(); };
      row.appendChild(btn); $('bookList').appendChild(row);
    }
    return;
  }
  if (bookWorld === '_badges') {
    $('bookList').innerHTML = '';
    G.badges.render($('bookSum'), $('bookList'));
    return;
  }
  const w = bookWorld, b = profile.book[w] || {};
  const rows = [];
  const rare = ['crystal', ...RARE_OF[w]];
  for (const k of rare) rows.push([k, ITEMS[k].name, 'Rare find']);
  for (const [k, f] of Object.entries(FINDS)) if (f.worlds === 'all' || f.worlds.includes(baseOf(w))) rows.push([k, f.name, 'Friendly find']);
  if (FINDS.fish.worlds.includes(baseOf(w))) rows.push(['goldfish', 'Golden ice fish', 'Very rare find']);
  rows.push(['wreck', 'Buried wreck', 'Old supply box']);
  rows.push(['trader', 'Trader', 'Visitor']);
  rows.push(['trap', 'Spike trap', 'A creature stepped on your trap']);
  for (const k of Object.keys(ENEMIES)) rows.push([k, ENEMIES[k].name, ENEMIES[k].camp ? 'Villain camp' : 'Wave creature']);
  for (const n of Object.keys(BIG)) rows.push(['big-' + BIG[n], 'Big ' + ENEMIES[BIG[n]].name.toLowerCase(), `Mini boss, wave ${n}`]);
  rows.push(['dragon', DRAGONS[w].name, 'Dragon, wave 50']);
  const rb = profile.book.rigs || {};
  for (const [k] of RIG_TREASURE) rows.push([k, ITEMS[k].name, ITEMS[k].tier === 'legend' ? 'Legendary rig treasure' : 'Super rare rig treasure', rb[k]]);
  for (const r of rows) if (r.length === 3) r.push(b[r[0]]);
  const got = rows.filter(r => r[3]).length;
  $('bookSum').textContent = `${planetById(w).name}: ${got} of ${rows.length} found · waves ${wavesOn(w)}/${LAST_WAVE} · ${profile.coins} coins`;
  $('bookList').innerHTML = rows.map(([k, name, kind, on]) => `<div class="entry ${on ? 'got' : ''}"><b>${on ? name : '?'}</b><span>${kind}</span></div>`).join('');
}

// ---------------- panels and pointer lock ----------------
let dragMode = false, lockFails = 0;
const panels = ['signPanel', 'landPanel', 'villagePanel', 'brewPanel', 'stovePanel', 'prizePanel', 'teamPanel', 'setPanel', 'chatPanel', 'giftPanel', 'buildPanel', 'homePanel', 'adPanel', 'rigPanel', 'bag', 'shipPanel', 'pause', 'win', 'title', 'beaconPanel', 'forgePanel', 'boxPanel', 'shopPanel', 'mapPanel', 'bookPanel', 'fallPanel', 'rewardPanel', 'travel', 'fbPanel'];
panels.push(...extraPanels); extraPanels.push = (...ids) => panels.push(...ids);
const panelOpen = () => panels.some(id => !$(id).classList.contains('hide'));
function requestLock() {
  if (dragMode) return;
  try {
    const r = canvas.requestPointerLock();
    if (r && r.catch) r.catch(() => onLockError());
  } catch (e) { onLockError(); }
}
function onLockError() {
  lockFails++;
  if (lockFails >= 2 || !('requestPointerLock' in canvas)) {
    dragMode = true;
    toast('Drag the mouse to look around');
  }
  if (!panelOpen()) $('lockmsg').classList.remove('hide');
}
document.addEventListener('pointerlockerror', onLockError);
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  if (locked) { lockFails = 0; $('lockmsg').classList.add('hide'); }
  else if (playing && !panelOpen() && launchT < 0 && !travelTo) openPanel('pause');
});
function openPanel(id) {
  if ($(id).classList.contains('hide') && !['title', 'travel'].includes(id)) { if (id === 'bookPanel' || id === 'landPanel' || id === 'signPanel') sfx.page(); else if (id === 'mapPanel') sfx.paper(); else sfx.open(); }
  for (const p of panels) $(p).classList.add('hide');
  $(id).classList.remove('hide');
  $('lockmsg').classList.add('hide');
  if (id === 'bag') renderBag();
  if (id === 'shipPanel') renderShip();
  if (id === 'beaconPanel') renderBeacon();
  if (id === 'forgePanel') renderForge();
  if (id === 'boxPanel') renderBox();
  if (id === 'stovePanel') farm.renderStove($('stoveList'));
  if (id === 'villagePanel') vill.render($('villageBody'), $('villageTitle'));
  if (id === 'brewPanel') renderBrew();
  if (id === 'landPanel') renderLand();
  if (id === 'shopPanel') renderShop();
  if (id === 'mapPanel') renderMap();
  if (id === 'bookPanel') renderBook();
  if (id === 'prizePanel') hooks.render($('prizeBody'));
  if (id === 'rigPanel') renderRig();
  if (id === 'homePanel') renderHome();
  if (id === 'buildPanel') renderBuild();
  if (id === 'giftPanel') renderGift();
  if (id === 'setPanel') renderSettings();
  if (id === 'chatPanel') renderChat();
  mouse.left = false;
  if (document.pointerLockElement) document.exitPointerLock();
}
function closePanels(relock = true) {
  if (playing && panels.some(p => !['title', 'travel'].includes(p) && !$(p).classList.contains('hide'))) sfx.close();
  for (const p of panels) $(p).classList.add('hide');
  if (document.activeElement && document.activeElement.id === 'signText') document.activeElement.blur();
  if (relock) resume();
}
function resume() {
  for (const p of panels) $(p).classList.add('hide');
  if (!dragMode) { requestLock(); if (!document.pointerLockElement) $('lockmsg').classList.remove('hide'); }
}
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closePanels()));
// every button gives a small soft tap when pressed
document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('button'); if (b && !b.disabled) sfx.tap(); }, true);
$('launchBtn').onclick = () => { if (state.won) { mapFromWin = false; openPanel('mapPanel'); } else launch(); };
$('mapBtn').onclick = () => { mapFromWin = true; openPanel('mapPanel'); };
$('stayBtn').onclick = landAgain;
$('resumeBtn').onclick = () => resume();
$('restartBtn').onclick = () => {
  if (!confirmRestart()) return;
  try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY + '-map'); } catch (e) { }
  setupWorld(null); resume();
};
let restartArmed = 0;
function confirmRestart() {
  // two clicks within 3 s, instead of a browser popup
  const now = performance.now();
  if (now - restartArmed < 3000) return true;
  restartArmed = now;
  $('restartBtn').textContent = 'Click again to wipe your world';
  setTimeout(() => { $('restartBtn').textContent = 'Start over'; }, 3000);
  return false;
}

// ---------------- input ----------------
const keys = new Set();
const mouse = { left: false, downAt: null, dragged: false };
const turn = (dx, dy) => {
  player.yaw -= dx * 0.0023 * settings.mouse;
  player.pitch = Math.max(-1.55, Math.min(1.55, player.pitch - dy * 0.0023 * settings.mouse));
};
window.addEventListener('keydown', (e) => {
  if (!playing) return;
  if (chat && chat.typing) return;
  if (G.photo && G.photo.on) { if (G.photo.key(e.code)) e.preventDefault(); return; }
  if (e.code === 'KeyP' && !panelOpen() && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) { G.photo.toggle(true); return; }
  if (e.target && e.target.id === 'signText') { if (e.code === 'Enter') signs.save(); else if (e.code === 'Escape') closePanels(); return; }
  if (e.code === 'KeyM' && launchT < 0) { if (!$('landPanel').classList.contains('hide')) closePanels(); else if (!panelOpen()) openPanel('landPanel'); return; }
  if (e.code === 'Escape') {
    if (dragMode || !document.pointerLockElement) {
      if (panelOpen()) { if (!$('win').classList.contains('hide')) return; closePanels(); } else openPanel('pause');
    }
    return;
  }
  if (e.code === 'KeyE' || e.code === 'Tab') {
    e.preventDefault();
    if (!$('bag').classList.contains('hide')) closePanels(); else if (!panelOpen() && launchT < 0) openPanel('bag');
    return;
  }
  if (e.code === 'KeyF') {
    if (!$('shipPanel').classList.contains('hide')) closePanels();
    else if (!panelOpen() && launchT < 0) { if (nearShip()) openPanel('shipPanel'); else toast('Walk up to the ship first'); }
    return;
  }
  if (e.code === 'KeyK') {
    if (!$('buildPanel').classList.contains('hide')) closePanels(); else if (!panelOpen() && launchT < 0 && state.won) openPanel('buildPanel');
    return;
  }
  if (e.code === 'KeyT' || (e.code === 'Enter' && !panelOpen())) {
    if (!$('chatPanel').classList.contains('hide')) closePanels(); else if (!panelOpen()) chat.open(e.code === 'Enter' || chat.online);
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyB') {
    if (!$('bookPanel').classList.contains('hide')) closePanels(); else if (!panelOpen() && launchT < 0) openPanel('bookPanel');
    return;
  }
  if (panelOpen()) return;
  if (e.code === 'KeyQ') adv.scan();
  if (e.code === 'KeyV') toggleRover();
  if (e.code === 'KeyY') toggleView();
  if (e.code === 'KeyU') backToTop();
  if (e.code === 'KeyN') findShip();
  if (e.code === 'KeyR') openPrizes();
  if (e.code === 'KeyH' && launchT < 0) { bookWorld = '_shop'; openPanel('bookPanel'); }
  if (/^Digit[1-9]$/.test(e.code)) { state.sel = +e.code[5] - 1; sfx.select(); renderHotbar(); }
  if (e.code === 'KeyG' && (params.has('debug') || profile.free || creative())) { player.fly = !player.fly; toast(player.fly ? 'Flying: Space to go up, C to go down. G to stop.' : 'Flying off.'); }
  if (e.code === 'Space') e.preventDefault();
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
// hold Z to talk (voice chat), also while racing
window.addEventListener('keydown', (e) => { if (e.code === 'KeyZ' && !e.repeat && chat && !chat.typing) chat.talk(true); });
window.addEventListener('keyup', (e) => { if (e.code === 'KeyZ' && chat) chat.talk(false); });
window.addEventListener('blur', () => { if (chat) chat.talk(false); });
window.addEventListener('blur', () => { keys.clear(); mouse.left = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  initAudio();
  if (!playing || panelOpen() || (G.photo && G.photo.on)) return;
  if (!dragMode && !document.pointerLockElement) { requestLock(); return; }
  if (dragMode) { mouse.downAt = [e.clientX, e.clientY, e.button, performance.now()]; mouse.dragged = false; }
  if (e.button === 0) mouse.left = true;
  if (e.button === 2 && !dragMode) useAction();
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouse.left = false;
  if (dragMode && mouse.downAt && e.button === 2 && !mouse.dragged) useAction();
  mouse.downAt = null;
});
window.addEventListener('mousemove', (e) => {
  if (!playing || panelOpen()) return;
  if (document.pointerLockElement === canvas) turn(e.movementX, e.movementY);
  else if (dragMode && mouse.downAt) {
    const [x0, y0] = mouse.downAt;
    if (!mouse.dragged && Math.hypot(e.clientX - x0, e.clientY - y0) > 5) { mouse.dragged = true; mouse.left = false; }
    if (mouse.dragged) turn(e.movementX * 1.4, e.movementY * 1.4);
  }
});
window.addEventListener('wheel', (e) => {
  if (!playing || panelOpen()) return;
  state.sel = (state.sel + (e.deltaY > 0 ? 1 : 8)) % 9; sfx.select(); renderHotbar();
}, { passive: true });
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  if (composer) composer.setSize(window.innerWidth, window.innerHeight);
  fitCamera();
});
window.addEventListener('beforeunload', writeSave);
document.addEventListener('visibilitychange', () => { if (document.hidden) writeSave(); });

// ---------------- touch controls ----------------
const tch = { move: null, ox: 0, oy: 0, jx: 0, jy: 0, look: new Map(), jump: false };
const STICK_R = 52;
function touchInput() {
  let r = tch.jx, f = -tch.jy;
  const m = Math.hypot(r, f);
  if (m < 0.15) { r = 0; f = 0; }
  return { f, r, jump: tch.jump, run: m > 0.92, down: false };
}
function stickTo(x, y) {
  const st = $('stick');
  if (x === null) { st.style.left = ''; st.style.top = ''; st.classList.remove('on'); }
  else { st.style.left = x + 'px'; st.style.top = y + 'px'; st.classList.add('on'); }
  $('knob').style.transform = '';
}
function setupTouch() {
  const onStart = (e) => {
    if (e.target.closest && e.target.closest('button')) return;   // let buttons get their tap
    e.preventDefault();
    initAudio();
    if (!playing || panelOpen()) return;
    for (const t of e.changedTouches) {
      const inPad = t.clientX < window.innerWidth * 0.45 && t.clientY > window.innerHeight * 0.3;
      if (inPad && tch.move === null) {
        tch.move = t.identifier; tch.ox = t.clientX; tch.oy = t.clientY; tch.jx = tch.jy = 0;
        stickTo(t.clientX, t.clientY);
      } else tch.look.set(t.identifier, [t.clientX, t.clientY]);
    }
  };
  const onMove = (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === tch.move) {
        let dx = t.clientX - tch.ox, dy = t.clientY - tch.oy;
        const d = Math.hypot(dx, dy);
        if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
        tch.jx = dx / STICK_R; tch.jy = dy / STICK_R;
        $('knob').style.transform = `translate(${dx}px, ${dy}px)`;
      } else if (tch.look.has(t.identifier)) {
        const [px, py] = tch.look.get(t.identifier);
        if (playing && !panelOpen()) turn((t.clientX - px) * 1.7, (t.clientY - py) * 1.7);
        tch.look.set(t.identifier, [t.clientX, t.clientY]);
      }
    }
  };
  const onEnd = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === tch.move) { tch.move = null; tch.jx = tch.jy = 0; stickTo(null); }
      tch.look.delete(t.identifier);
    }
  };
  for (const el of [canvas, $('touch')]) {
    el.addEventListener('touchstart', onStart, { passive: false });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd); el.addEventListener('touchcancel', onEnd);
  }
  // buttons: pointer events, so they also work with a mouse when testing
  const hold = (id, down, up) => {
    const el = $(id);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); initAudio(); el.classList.add('on'); down(); });
    const off = (e) => { if (!el.classList.contains('on')) return; el.classList.remove('on'); up(); };
    el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
    el.addEventListener('touchstart', (e) => { e.stopPropagation(); }, { passive: true });
  };
  hold('tDig', () => { mouse.left = true; }, () => { mouse.left = false; });
  hold('tJump', () => { tch.jump = true; }, () => { tch.jump = false; });
  hold('tPlace', () => useAction(), () => { });
  const tap = (id, fn) => $(id).addEventListener('click', (e) => { e.preventDefault(); initAudio(); fn(); });
  tap('tBag', () => { if (launchT < 0) openPanel('bag'); });
  tap('tMap', () => { if (launchT < 0) openPanel('landPanel'); });
  tap('tShip', () => { if (launchT >= 0) return; if (nearShip()) openPanel('shipPanel'); else findShip(); });
  tap('tPause', () => openPanel('pause'));
  tap('tBook', () => { if (launchT < 0) openPanel('bookPanel'); });
  tap('tChat', () => chat.open(false));
  tap('tFly', () => { if (!profile.free && !creative()) return; player.fly = !player.fly; toast(player.fly ? 'Flying: hold Jump to go up. Tap Fly again to land.' : 'Flying off.'); });
  hold('tScan', () => adv.scan(), () => { });
  tap('tRover', () => toggleRover());
  tap('tView', () => toggleView());
  tap('tPrize', () => openPrizes());
  tap('tShop', () => { if (launchT < 0) { bookWorld = '_shop'; openPanel('bookPanel'); } });
  $('goal').addEventListener('click', () => $('goal').classList.toggle('open'));
  document.querySelectorAll('.close').forEach(b => { b.textContent = 'Close'; });
  const fs = $('fullBtn');
  const root = document.documentElement;
  if (!root.requestFullscreen && !root.webkitRequestFullscreen) fs.remove();
  else fs.onclick = () => {
    try {
      const r = root.requestFullscreen ? root.requestFullscreen() : root.webkitRequestFullscreen();
      if (r && r.then) r.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }).catch(() => toast('Full screen is not allowed here'));
    } catch (e) { toast('Full screen is not allowed here'); }
  };
  // stop the page from scrolling or zooming under your thumbs
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  dragMode = true;   // no mouse capture on touch screens
}
if (TOUCH) setupTouch();

// ---------------- digging and placing ----------------
const dig = { x: 0, y: 0, z: 0, p: 0, hitT: 0, denied: false, on: false };
let hit = null;
const tileColors = {};
function colorsOf(id) {
  if (tileColors[id]) return tileColors[id];
  const t = BLOCKS[id].tiles, name = typeof t === 'string' ? t : t.side;
  const d = atlas.tileCanvases[name].getContext('2d').getImageData(0, 0, 16, 16).data;
  const out = [];
  for (let k = 0; k < 6; k++) { const i = ((k * 37) % 256) * 4; out.push(new THREE.Color(`rgb(${d[i]},${d[i + 1]},${d[i + 2]})`)); }
  return (tileColors[id] = out);
}
function toolForTier(t) { return t === 1 ? 'a Rock pickaxe' : 'an Iron drill'; }
let aim = null;     // creature, find or trader under the crosshair
function updateDig(dt) {
  if (mouse.left && aim && aim.kind === 'enemy' && (!hit || aim.t < hit.t) && !panelOpen() && launchT < 0) {
    adv.attack(aim); dig.on = false; dig.p = 0; crackBox.visible = false; return;
  }
  if (mouse.left && !hit && !panelOpen() && launchT < 0 && adv.enemies.length) adv.attack(null);
  if (!mouse.left || !hit || panelOpen() || launchT >= 0) { dig.on = false; dig.p = 0; crackBox.visible = false; dig.denied = false; return; }
  const b = BLOCKS[hit.id];
  if (!dig.on || dig.x !== hit.x || dig.y !== hit.y || dig.z !== hit.z) Object.assign(dig, { x: hit.x, y: hit.y, z: hit.z, p: 0, hitT: 0, on: true, denied: false });
  if (!b.breakable || visiting) { crackBox.visible = false; if (visiting && !dig.denied) { dig.denied = true; toast('You are visiting. Nothing can be dug here.'); } return; }
  const tier = creative() ? 9 : toolTier();
  if (tier < b.tier) {
    if (!dig.denied) { dig.denied = true; sfx.deny(); toast(`You need ${toolForTier(b.tier)} to dig ${b.name.toLowerCase()}`); }
    return;
  }
  dig.p += creative() ? dt * 8 : dt * TOOL_SPEED[tier] / b.time * (1 + 0.2 * (profile.ups && profile.ups.dig || 0));
  dig.hitT -= dt;
  if (dig.hitT <= 0) { dig.hitT = 0.22; sfx.hit(b.time > 1.5, matOf(hit.id)); bits.chips(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, colorsOf(hit.id), 4); }
  crackBox.visible = true; crackBox.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
  crackMat.map = cracks[Math.min(5, Math.floor(dig.p * 6))];
  if (dig.p >= 1 && b.crop) {
    // picking a plant: ripe ones give food and seeds
    bits.burst(hit.x, hit.y, hit.z, colorsOf(hit.id)); sfx.harvest();
    if (creative()) world.set(hit.x, hit.y, hit.z, B.AIR); else farm.pickCrop(hit.x, hit.y, hit.z, hit.id, false);
    dig.on = false; dig.p = 0; crackBox.visible = false; writeSave(); return;
  }
  if (dig.p >= 1 && BLOCKS[hit.id].power) mach.removed(hit.x, hit.y, hit.z);
  if (dig.p >= 1 && hit.id === B.SIGN) signs.removed(hit.x, hit.y, hit.z);
  if (dig.p >= 1 && BLOCKS[hit.id].low === undefined && BLOCKS[world.get(hit.x, hit.y + 1, hit.z)].low) {
    // a wire or track on top falls off with the block under it
    const up = world.get(hit.x, hit.y + 1, hit.z); world.set(hit.x, hit.y + 1, hit.z, B.AIR); mach.removed(hit.x, hit.y + 1, hit.z);
    if (!creative() && BLOCKS[up].item) give(BLOCKS[up].item, 1, true);
  }
  if (dig.p >= 1 && creative()) {
    world.set(hit.x, hit.y, hit.z, B.AIR);
    if (hit.id === B.SOIL) farm.soilGone(hit.x, hit.y, hit.z);
    bits.burst(hit.x, hit.y, hit.z, colorsOf(hit.id)); sfx.break(b.time > 1.5, matOf(hit.id));
    dig.on = false; dig.p = 0; crackBox.visible = false; return;
  }
  if (dig.p >= 1) {
    world.set(hit.x, hit.y, hit.z, B.AIR);
    bits.burst(hit.x, hit.y, hit.z, colorsOf(hit.id));
    sfx.break(b.time > 1.5, matOf(hit.id));
    if (b.item) give(b.item, 1);
    if (b.item && events.double()) give(b.item, 1, true);
    juice.broke(hit.id, hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
    if (hit.id === B.SOIL) farm.soilGone(hit.x, hit.y, hit.z);
    if (b.loot) openSupply();
    if (hit.id === B.RIG) { const st = removeRig(look.planet.id, hit.x, hit.y, hit.z); for (const it in st) give(it, st[it], true); markSeen(); toast('You picked up the rig and everything it dug.'); }
    if (hit.id === B.FLAG && state.flag && state.flag.x === hit.x && state.flag.y === hit.y && state.flag.z === hit.z) { state.flag = null; homeLv = 0; toast('You took down your Home flag. This is no longer your home.'); }
    if (hit.id === B.BOX) { const k = `${hit.x},${hit.y},${hit.z}`, bx = state.boxes[k]; if (bx) { for (const it in bx) give(it, bx[it], true); delete state.boxes[k]; toast('The box was emptied into your bag.'); } }
    if (b.item && (ITEMS[b.item].rare || b.item === 'crystal') && note(look.planet.id, b.item)) {
      toast(`New in your book: ${ITEMS[b.item].name}!${ITEMS[b.item].rare ? ' The Trader pays well for it.' : ''}`);
    }
    state.stats.mined++; G.track('mine'); if (b.item && ['ice', 'iron', 'crystal', 'gold'].includes(b.item)) G.track('dig_' + b.item);
    { const lk = hooks.dug(); if (lk) { toast(lk); sfx.coin(); bits.burst(hit.x, hit.y, hit.z, GOLDS); } }
    if (!inCamp && treasures) treasures.dug(hit.id);
    dig.on = false; dig.p = 0; crackBox.visible = false;
    renderGoal();
  }
}
function openSupply() {
  const first = note(look.planet.id, 'wreck');
  const coins = 15 + Math.floor(Math.random() * 30);
  profile.coins += coins;
  const loot = { sheet: 2 + Math.floor(Math.random() * 3), crystal: 1 + Math.floor(Math.random() * 2) };
  if (Math.random() < 0.5) loot.gem = 1;
  if (Math.random() < 0.4) loot.fuelcell = 1;
  if (Math.random() < 0.3) loot.gold = 2;
  loot[['beanseed', 'lettuceseed', 'potato'][Math.floor(Math.random() * 3)]] = 2 + Math.floor(Math.random() * 2);
  for (const k in loot) give(k, loot[k], true);
  sfx.catch(); setTimeout(() => sfx.coin(), 300);
  banner('Old supply box!', `+${coins} coins, ` + Object.entries(loot).map(([k, n]) => `${n} ${ITEMS[k].name}`).join(', ') + (first ? ' · new in your book' : ''));
  saveProfile();
  if (!inCamp && treasures) setTimeout(() => treasures.box(), 2800);
}
function useAction() {
  if (visiting) { toast('You are visiting. Nothing can be built or used here.'); return; }
  if (photo.on) return;
  if (launchT >= 0) return;
  if (mach.riding()) { mach.getOff(); return; }
  if (!inCamp && !team) for (const f of useHooks) if (f()) return;
  if (state.hotbar[state.sel] === 'lock' && has('lock') && raiders.useLock(hit)) return;
  { const h = state.hotbar[state.sel];
    if (h && has(h) > 0 && ITEMS[h].hold && !(aim && aim.t < 4 && (!hit || aim.t < hit.t))) {
      if (h === 'rod') { mach.useRod(rayO, fwd, hit); return; }
      if (h === 'boat') { mach.startBoat(rayO, fwd); return; }
      if (h === 'cart') { mach.startCart(hit); return; }
      if (h === 'sling') { sling.shoot(rayO, fwd); return; }
    } }
  const fr = (inCamp || team) && friends.friendAt(rayO, fwd, rayT0 + 4);
  if (fr && rayT0) fr.t -= rayT0;
  if (fr && (!hit || fr.t < hit.t)) { openGift(fr.o); return; }
  const vp = vill.pick(rayO, fwd, rayT0 + 4.5);
  if (vp && (!hit || vp.t - rayT0 < hit.t) && (!aim || vp.t - rayT0 < aim.t)) { vill.talk(vp.p); return; }
  const hp = herd.pick(rayO, fwd, rayT0 + 4.5);
  if (hp && (!hit || hp.t - rayT0 < hit.t) && (!aim || hp.t - rayT0 < aim.t)) { herd.feed(hp.a, state.hotbar[state.sel]); writeSave(); return; }
  if (aim && aim.kind === 'find' && aim.t < 4 && (!hit || aim.t < hit.t) && !creative() && !inCamp) {
    const h = state.hotbar[state.sel];
    if (h && has(h) > 0 && herd.FAVOURITE[aim.ent.kind] === h && herd.tame(aim.ent, h)) { adv.removeFind(aim.ent); writeSave(); return; }
  }
  if (aim && (!hit || aim.t < hit.t)) {
    if (creative() && aim.kind !== 'enemy') { toast('In Creative mode the Trader and friendly finds have nothing for you. Play in Survival for rewards.'); return; }
    if (aim.kind === 'trader') { openPanel('shopPanel'); return; }
    if (aim.kind === 'enemy') { adv.attack(aim); return; }
    if (aim.kind === 'find' && aim.t < 3.5) { if (adv.catchFind(aim.ent)) { adv.removeFind(aim.ent); G.track('find'); } return; }
  }
  const held0 = state.hotbar[state.sel];
  // farming: plant a seed on Farm soil, or pick a ripe plant
  if (held0 && has(held0) > 0 && ITEMS[held0].seed && farm.tryPlant(held0, hit)) { writeSave(); return; }
  if (hit && BLOCKS[hit.id].crop && hit.t < 5) { farm.useCrop(hit); writeSave(); return; }
  if (held0 && has(held0) > 0 && ITEMS[held0].drink && !(hit && BLOCKS[hit.id].use)) { drink(held0); writeSave(); return; }
  if (held0 && has(held0) > 0 && ITEMS[held0].food && !(hit && BLOCKS[hit.id].use)) {
    if (ITEMS[held0].seed && hit && hit.id === B.SOIL) { toast('Aim at the top of the Farm soil to plant it.'); return; }
    farm.eat(held0); writeSave(); return;
  }
  if (held0 && has(held0) > 0 && ITEMS[held0].seed && !ITEMS[held0].block) { toast(`Plant ${ITEMS[held0].name.toLowerCase()} on top of Farm soil (make Farm soil in your bag).`); return; }
  if (!hit) return;
  if (BLOCKS[hit.id].ship && creative()) { toast('In Creative mode the ship stays here. Pick another world from the pause menu.'); return; }
  if (BLOCKS[hit.id].ship) { if (inCamp) { toast('This ship stays in the Friends\' camp. To go back to your worlds, use Pick another world in the pause menu.'); return; } openPanel('shipPanel'); return; }
  if (inCamp && BLOCKS[hit.id].use === 'beacon') { toast('No waves in the Friends\' camp. It is a safe place to build together.'); return; }
  const use = BLOCKS[hit.id].use;
  if (!inCamp) for (const f of blockUseHooks) if (f(hit, use)) return;
  if (use === 'beacon' && creative()) { toast('No waves in Creative mode. Play in Survival or Hardcore to fight them.'); return; }
  if (use === 'beacon') { openPanel('beaconPanel'); return; }
  if (use === 'stove') { openPanel('stovePanel'); return; }
  if (use === 'switch') { mach.toggleSwitch(hit); return; }
  if (use === 'brew') { openPanel('brewPanel'); return; }
  if (use === 'sign') { signs.open(hit.x, hit.y, hit.z); return; }
  if (use === 'forge') { openPanel('forgePanel'); return; }
  if (use === 'box') { openBox = `${hit.x},${hit.y},${hit.z}`; openPanel('boxPanel'); return; }
  if (use === 'rig' && creative()) { toast('Mining rigs only dig in Survival.'); return; }
  if (use === 'rig') { openRig = [hit.x, hit.y, hit.z]; openPanel('rigPanel'); return; }
  if (use === 'door') { world.set(hit.x, hit.y, hit.z, hit.id === B.DOOR ? B.DOOR_OPEN : B.DOOR); sfx.door(hit.id === B.DOOR); return; }
  if (use === 'home') {
    if (!state.flag || state.flag.x !== hit.x || state.flag.y !== hit.y || state.flag.z !== hit.z) { state.flag = { x: hit.x, y: hit.y, z: hit.z, name: (state.flag && state.flag.name) || '' }; toast('This flag is your home now.'); }
    openPanel('homePanel'); return;
  }
  if (use === 'garden') {
    const k = `${hit.x},${hit.y},${hit.z}`, g = state.gardens || (state.gardens = {});
    if (hit.id === B.GARDEN_RIPE) {
      world.set(hit.x, hit.y, hit.z, B.GARDEN); g[k] = Date.now();
      give('fruit', 2, true); sfx.harvest(); if (note(look.planet.id, 'fruit')) toast('New in your book: Moss fruit! Hold it and use it to eat.');
      writeSave(); return;
    }
    if (!g[k]) g[k] = Date.now();
    const left = Math.max(0, Math.ceil((g[k] + growTime(homeLv) - Date.now()) / 1000));
    toast(`Moss fruit is growing. Ready in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}.`); return;
  }
  if (use === 'bed') { state.home = { x: hit.x, y: hit.y, z: hit.z }; if (adv.sleep()) sfx.sleep(); writeSave(); return; }
  if (use === 'airmaker' && !state.hotbar[state.sel]) { toast('Air maker: stand near it to fill your air.'); return; }
  const item = state.hotbar[state.sel];
  if (!item || !ITEMS[item].block) { toast(says('Pick a block to place (1 to 9)')); return; }
  const x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
  if (y < 0 || y >= H || world.get(x, y, z) !== B.AIR) return;
  const p = player.pos;
  if (x + 1 > p.x - PW && x < p.x + PW && y + 1 > p.y && y < p.y + PH && z + 1 > p.z - PW && z < p.z + PW) return;
  if (inCamp && item === 'rig') { sfx.deny(); toast('Mining rigs only work on your own worlds.'); return; }
  if (item === 'rig' && creative()) { sfx.deny(); toast('Mining rigs only work in Survival.'); return; }
  if (item === 'rig' && rigCount() >= rigSlots()) { sfx.deny(); toast(`All ${rigSlots()} rig slots are in use. Open your bag to unlock another slot.`); return; }
  let pid = ITEMS[item].block;
  if (BLOCKS[pid].track) { const fx = Math.abs(Math.sin(player.yaw)), fz = Math.abs(Math.cos(player.yaw)); if (fx > fz) pid = pid === B.TRACK ? B.TRACK_X : B.FAST_X; }
  if (BLOCKS[pid].low && !BLOCKS[world.get(x, y - 1, z)].solid) { toast(`${ITEMS[item].name} has to lie on the ground.`); return; }
  world.set(x, y, z, pid);
  mach.placed(x, y, z, pid);
  take(item, 1);
  if (pid === B.SIGN) { sfx.place('wood'); signs.open(x, y, z); state.stats.placed++; G.track('place'); return; }
  if (item === 'flag') {
    const moved = !!state.flag;
    state.flag = { x, y, z, name: (state.flag && state.flag.name) || '' };
    homeLv = levelOf(comfort(world, state.flag).score);
    note(look.planet.id, 'home');
    banner(moved ? 'Your home moved here' : 'Home sweet home!', 'Put cosy things near the flag to make your home better. Use the flag to see how.');
  }
  if (item === 'garden') { (state.gardens || (state.gardens = {}))[`${x},${y},${z}`] = Date.now(); toast(`Garden bed planted. Moss fruit will be ready in ${Math.round(growTime(homeLv) / 60000)} minutes, even if you leave.`); }
  if (item === 'rig') {
    const ores = placeRig(world, look.planet.id, x, y, z);
    toast(`Mining rig set up! It will dig: ${Object.keys(ores).map(k => ITEMS[k].name).join(', ')}.`);
  }
  state.stats.placed++; G.track('place');
  sfx.place(matOf(pid));
}

// ---------------- main loop ----------------
const race = createRace({ renderer, sfx, track: (e, n) => G.track(e, n), get profile() { return profile; }, saveProfile, touch: TOUCH,
  onExit: () => { playMusic(inCamp ? 'camp' : look.planet.id); fitCamera(); renderer.setSize(window.innerWidth, window.innerHeight, false); if (!$('title').classList.contains('hide')) return; if (playing) openPanel('pause'); } });
function openRace() { if (friends) friends.where('race'); initAudio(); playMusic('race'); closePanels(false); $('title').classList.add('hide'); race.open(); }
$('raceBtn').onclick = () => { initAudio(); openRace(); };
$('raceBtn2').onclick = () => openRace();
const clock = new THREE.Clock();
const fwd = new THREE.Vector3();
let goalTimer = 0, saveTimer = 0, fpsT = 0, fpsN = 0;
const showFps = params.has('fps');

function covered() {
  const x = Math.floor(camera.position.x), z = Math.floor(camera.position.z);
  for (let y = Math.floor(camera.position.y) + 1; y < Math.min(H, camera.position.y + 14); y++) if (world.solid(x, y, z)) return true;
  return false;
}

// ?film: the game only moves when told to (a fixed step per frame), so a bot can record a smooth video
const FILM = params.has('film');
const nextFrame = () => { if (!FILM) requestAnimationFrame(frame); };
function frame(filmDt, noDraw) {
  const rawDt = FILM ? (filmDt || 1 / 24) : Math.min(0.05, clock.getDelta());
  const dt = G.juice ? G.juice.scale(rawDt) : rawDt;
  if (FILM) clock.elapsedTime += dt;
  if (chat) chat.update(dt);
  if (sounds) {
    const wid = look.planet.id, wet = weatherOn || params.has('weather');
    sounds.update(rawDt, {
      playing, race: race.active, title: !$('title').classList.contains('hide'), station: !!station, camp: inCamp, world: wid,
      night: adv.isDark(), storm: !!(state.storm && state.storm.on) || (wid === 'proxima' && wet),
      rain: wid === 'trappist1e' && wet, thunder: wid === 'trappist1e',
      air: state.air ?? 100, hp: state.hp ?? 20, maxHp: MAX_HP, food: state.food, safeAir: G.calm() || nearShip() || launchT >= 0,
      riding: mach.riding(), rideSpeed: mach.rideSpeed ? mach.rideSpeed() : 0, mounted: !!mounts.riding,
      villagers: vill.people ? vill.people.map(v => v.pos) : [],
    });
  }
  tmTick(dt, playing);
  if (race.active) { race.frame(dt); nextFrame(); return; }
  if (playing && friends) friends.update(dt, clock.elapsedTime);
  if (pets) pets.update(playing && !panelOpen() ? dt : 0);
  updateChunks(playing ? 6 : 14);

  const active = playing && !panelOpen() && launchT < 0;
  const input = active && TOUCH ? touchInput() : active ? {
    f: (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0),
    r: (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
    jump: keys.has('Space'), run: keys.has('ShiftLeft') || keys.has('ShiftRight'), down: keys.has('KeyC'),
  } : { f: 0, r: 0, jump: false, run: false };
  if (playing) {
    const ev = mach.riding() ? (mach.ride(dt, input), {}) : player.update(dt, input);
    updateGuide(dt, ev);
    updateRover(dt);
    if (ev.stepped && !player.swimming) sfx.step(sounds.ground());
    if (ev.jumped) sfx.jump();
    if (ev.landed) { sfx.land(sounds.ground(), player.vel && player.vel.y < -12); const gx = Math.floor(player.pos.x), gy = Math.floor(player.pos.y) - 1, gz = Math.floor(player.pos.z), gid = world.get(gx, gy, gz); if (gid) bits.puff(player.pos.x, player.pos.y, player.pos.z, colorsOf(gid)); }
    if (ev.stepped && !player.rover && !player.swimming) { const gid = world.get(Math.floor(player.pos.x), Math.floor(player.pos.y) - 1, Math.floor(player.pos.z)); if (gid === B.REDDIRT || gid === B.DUST) prints.step(player.pos.x, Math.floor(player.pos.y), player.pos.z, player.yaw); }
    if (player.pos.y < -20) { player.pos.y = world.surfaceY(Math.floor(player.pos.x), Math.floor(player.pos.z)) + 2; player.vel.y = 0; }
    state.stats.time += dt;
  }

  // camera
  camera.position.set(player.pos.x, player.pos.y + EYE + (player.rover ? 0.35 : 0) + (mounts.riding ? 1.1 : 0), player.pos.z);
  if (launchT >= 0 && shipMesh) {
    // watch the ship go
    const target = shipMesh.position.clone().add(new THREE.Vector3(4.5, 2.5, 2.5));
    const d = target.clone().sub(camera.position);
    const wantYaw = Math.atan2(-d.x, -d.z), wantPitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
    let dy = wantYaw - player.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    player.yaw += dy * Math.min(1, dt * 3); player.pitch += (wantPitch - player.pitch) * Math.min(1, dt * 3);
    const shake = Math.max(0, 1 - Math.abs(launchT - 2) / 3) * 0.08;
    camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake;
  }
  if (shakeAmt > 0) { camera.position.x += (Math.random() - 0.5) * shakeAmt; camera.position.y += (Math.random() - 0.5) * shakeAmt; shakeAmt = Math.max(0, shakeAmt - dt * 1.5); }
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  if (G.photo && G.photo.on) G.photo.camera(camera, rawDt);
  camera.updateMatrixWorld();
  updateHeld(dt);

  // what am I looking at
  camera.getWorldDirection(fwd);
  eyeV.copy(camera.position);
  placeCam(dt, fwd);
  // aim along the middle of the screen; reach is still measured from your eyes
  hit = playing && launchT < 0 ? world.raycast(rayO, fwd, rayT0 + 5.5) : null;
  if (hit && rayT0) { hit.t -= rayT0; if (hit.t < -1.2 || hit.t > 5.5) hit = null; }
  aim = playing && launchT < 0 ? adv.pick(rayO, fwd, rayT0 + 6) : null;
  if (aim && rayT0) { aim.t -= rayT0; if (aim.t < -1 || aim.t > 6) aim = null; }
  let frAim = (inCamp || team) && playing && friends.friendAt(rayO, fwd, rayT0 + 4);
  if (frAim && rayT0) frAim.t -= rayT0;
  updateBody(dt);
  const vAim = playing ? vill.pick(rayO, fwd, rayT0 + 4.5) : null, hAim = playing && !vAim ? herd.pick(rayO, fwd, rayT0 + 4.5) : null;
  if (vAim && (!hit || vAim.t - rayT0 < hit.t)) {
    outline.visible = false;
    $('target').textContent = `${vAim.p.name} the ${VJOBS[vAim.p.job].name} · ${TOUCH ? 'tap Use' : 'right click'} to trade`;
  } else if (hAim && (!hit || hAim.t - rayT0 < hit.t)) {
    outline.visible = false;
    const a = hAim.a;
    $('target').textContent = `Your ${FINDS[a.kind].name}${a.baby ? ' (baby)' : ''}${a.love ? ' ♥' : ''} · feed it ${ITEMS[herd.FAVOURITE[a.kind]].name.toLowerCase()}`;
  } else if (frAim && (!hit || frAim.t < hit.t)) {
    outline.visible = false;
    $('target').textContent = `${frAim.o.name || 'A friend'} · right click (or Use) to give a gift`;
  } else if (aim && (!hit || aim.t < hit.t)) {
    outline.visible = false;
    const e = aim.ent;
    if (aim.kind === 'enemy') $('target').innerHTML = `${e.name} <span class="hpbar"><i style="width:${Math.max(0, e.hp / e.max * 100)}%"></i></span>`;
    else if (aim.kind === 'trader') $('target').innerHTML = says('Trader · right click to trade');
    else $('target').innerHTML = `${FINDS[e.kind].name}${e.gold ? ' (golden!)' : ''} · ${FINDS[e.kind].fly ? 'stand under it' : 'walk up to it'}${state.hotbar[state.sel] === herd.FAVOURITE[e.kind] ? ', or Use to tame it' : ''}`;
  } else if (hit) {
    outline.visible = true; outline.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
    const b = BLOCKS[hit.id];
    let txt = b.name;
    if (b.ship) txt += ' · right click or F';
    else if (b.use === 'beacon') txt += ' · right click to start a wave';
    else if (b.use && b.use !== 'airmaker') txt += ' · right click to use';
    else if (b.breakable && toolTier() < b.tier) txt += ` · <span class="need">needs ${toolForTier(b.tier).replace(/^an? /, '')}</span>`;
    else if (!b.breakable) txt += ' · too hard to dig';
    $('target').innerHTML = says(txt);
  } else { outline.visible = false; $('target').textContent = ''; }
  if (playing && !inCamp && !team) for (const f of hintHooks) { const h = f(); if (h) { $('target').textContent = h; outline.visible = false; break; } }
  updateDig(dt);

  // ship launch
  if (launchT >= 0 && shipMesh) {
    launchT += dt;
    const lift = Math.max(0, launchT - 1.2);
    shipMesh.position.y = shipMesh.userData.base + lift * lift * 2.2 * Math.sqrt(0.38 / look.gravity);
    shipMesh.rotation.z = Math.min(0.25, lift * 0.04);
    const bx = shipMesh.position.x, by = shipMesh.position.y, bz = shipMesh.position.z;
    for (let k = 0; k < 10; k++) {
      flames.emit(bx + 1 + Math.random() * 7, by + 0.6, bz + 0.5 + Math.random() * 4, (Math.random() - 0.5) * 2, -6 - Math.random() * 6, (Math.random() - 0.5) * 2, 0.5 + Math.random() * 0.4);
      if (launchT < 3) smoke.emit(bx + Math.random() * 9, SHIP_BASE + 0.5, bz + Math.random() * 5, (Math.random() - 0.5) * 8, 0.5 + Math.random(), (Math.random() - 0.5) * 8, 2.5);
    }
    if (launchT > 6.5 && travelTo) { travel(travelTo); }
    else if (launchT > 6.5) {
      launchT = -1; state.won = true; sfx.win();
      const m = Math.floor(state.stats.time / 60), s = Math.floor(state.stats.time % 60);
      $('winStats').textContent = `Time: ${m} min ${s} s · Blocks dug: ${state.stats.mined} · Blocks placed: ${state.stats.placed}`;
      openPanel('win'); writeSave();
    }
  } else if (playing) {
    // smoke from the broken bits
    for (const id in SMOKE_POINTS) {
      if (state.fixed[id] || Math.random() > 0.35) continue;
      const [x, y, z] = SMOKE_POINTS[id];
      smoke.emit(x + (Math.random() - 0.5) * 0.8, y, z + (Math.random() - 0.5) * 0.8, 0.25 + Math.random() * 0.2, 0.9 + Math.random() * 0.5, (Math.random() - 0.5) * 0.3, 3 + Math.random());
    }
  }
  smoke.update(dt, -0.1, (t) => Math.min(1, t * 2) * 0.9);
  flames.update(dt, 0, (t) => t);
  bits.update(dt, world);

  // light, sky, day and night, waves, finds
  adv.update(dt);
  if (playing) { updateHome(dt); farm.update(dt); mach.update(dt); vill.update(dt); if (!inCamp && !station && !visiting) herd.update(dt); signs.update(dt); sling.update(dt); if (!inCamp && !station && !visiting) robot.update(dt); for (const f of frameHooks) f(dt); if (!inCamp && !team) land.update(dt); updateFx(dt); if (!creative() && !inCamp) farm.hungerTips(); }
  sky.position.copy(camera.position);
  lavaSea.update(dt, camera.position);
  updateLooks(dt);
  if (water) {
    water.update(dt, camera.position);
    player.waterY = water.level ?? lavaSea.level;
    const under = water.under(camera.position);
    $('underwater').classList.toggle('on', under && playing);
    if (under) { scene.fog.color.set(0x0e4a5a); scene.fog.near = 1; scene.fog.far = 22; }
    else if (scene.fog.far === 22) { scene.fog.color.set(fogBase); scene.fog.near = RENDER_R * CS * 0.35; scene.fog.far = RENDER_R * CS - 4; }
  }
  nightCover.position.copy(camera.position);
  sun.position.copy(player.pos).addScaledVector(adv.sunDir.y > 0.02 ? adv.sunDir : new THREE.Vector3(adv.sunDir.x, 0.02, adv.sunDir.z), 80);
  sun.target.position.set(player.pos.x, player.pos.y, player.pos.z);
  const want = adv.isDark() ? 30 : 0;
  lamp.intensity += (want - lamp.intensity) * Math.min(1, dt * 4);

  // hud
  if (playing) {
    let guided = updateWay(dt);
    if (updateFinder(dt)) guided = true;
    missionT -= dt; if (missionT <= 0) { missionT = 0.4; renderMission(); }
    const d = SHIP_CENTER.clone().sub(camera.position); d.y = 0;
    const dist = d.length();
    if (!guided) { $('compass').classList.toggle('hide', dist < 7); $('compass').querySelector('span').textContent = 'Ship'; }
    if (!guided && dist >= 7) {
      let rel = Math.atan2(-d.x, -d.z) - player.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      $('compass').querySelector('.arrow').style.transform = `rotate(${-rel}rad)`;
      $('shipDist').textContent = `${Math.round(dist)} m`;
    }
    const below = station || visiting ? 0 : groundAbove();
    $('depth').classList.toggle('hide', below < 2);
    $('depth').textContent = `${below} blocks down`;
    $('upBtn').classList.toggle('hide', below < 3 || panelOpen() || player.fly);
    if (below >= 3 && !upTold) { upTold = true; toast(TOUCH ? 'Deep down! Hold Jump next to a wall to climb, or tap "Back to the top".' : 'Deep down! Hold Space next to a wall to climb, or press U to go back to the top.'); }
    const hint = $('hint');
    if (!hint.classList.contains('big') || panelOpen()) hint.textContent = nearShip() && launchT < 0 && !panelOpen() ? says('Press F to open the ship') : '';
    if (TOUCH) { const nr = nearShip(); $('tShip').classList.toggle('far', !nr && findT <= 0); $('tShip').classList.toggle('finding', findT > 0); $('tShip').textContent = nr ? 'Ship' : 'Find ship'; }
    goalTimer -= dt; if (goalTimer <= 0) { goalTimer = 0.5; renderGoal(); }
    renderStatus();
    saveTimer -= dt; if (saveTimer <= 0) { saveTimer = 10; writeSave(); }
  }
  if (showFps) { fpsT += dt; fpsN++; if (fpsT > 0.5) { $('fps').textContent = `${Math.round(fpsN / fpsT)} fps`; fpsT = 0; fpsN = 0; } }

  if (!noDraw) { if (useGlow()) { setupGlow(); composer.render(); } else renderer.render(scene, camera); if (G.photo && G.photo.on) G.photo.capture(renderer.domElement); }
  nextFrame();
}


// ---------------- status: health, air, coins, wave, lost bag ----------------
let statusT = 0;
function renderStatus() {
  { const line = [playing && !inCamp && !team && !station && !visiting ? statusHooks.map(f => f()).filter(Boolean).join(' · ') : '', playing && !visiting && G.social ? G.social.status() : ''].filter(Boolean).join(' · ');
    $('newsLine').textContent = line; $('newsLine').classList.toggle('hide', !line); }
  { const bb = $('bossBar'), e = playing && adv.enemies.find(x => (x.boss || x.mini) && x.hp > 0);
    bb.classList.toggle('hide', !e);
    if (e) { $('bossName').textContent = e.name; $('bossFill').style.width = `${Math.max(0, e.hp / e.max * 100)}%`; } }
  $('hpFill').style.width = `${state.hp / MAX_HP * 100}%`;
  $('airFill').style.width = `${state.air / MAX_AIR * 100}%`;
  $('airFill').classList.toggle('low', state.air < 25);
  const food = state.food ?? MAX_FOOD;
  $('foodFill').style.width = `${food / MAX_FOOD * 100}%`;
  $('foodFill').classList.toggle('low', food < 5);
  const tag = creative() ? 'Creative' : hardcore() ? 'Hardcore' : profile.diff !== 'normal' && !inCamp ? diff().name : '';
  const fxs = Object.entries(state.fx || {}).filter(([, v]) => v > 0).map(([k, v]) => `${FX_NAMES[k]} ${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`);
  $('fxTag').textContent = fxs.join(' · ');
  $('modeTag').textContent = tag; $('modeTag').className = tag ? 'mt-' + (creative() ? 'c' : hardcore() ? 'h' : profile.diff) : '';
  document.body.classList.toggle('creative', creative());
  $('hpFill').classList.toggle('low', state.hp < 6);
  $('hurt').style.opacity = Math.min(1, adv.flash * 2.5) + (state.air <= 0 ? 0.35 : 0);
  statusT -= 1 / 30;
  const len = adv.dayLength();
  $('daytime').textContent = !len ? 'Always day' : adv.daylight > 0.35 ? 'Day' : 'Night';
  $('coins').textContent = `${profile.coins} coins`;
  const hm = G.home();
  $('homeTag').classList.toggle('hide', !hm.at);
  if (hm.at) $('homeTag').textContent = `${homeName()} · ${LEVELS[homeLv].name}${giftReady() ? ' · gift waiting!' : ''}`;
  const w = adv.wave;
  if (w) {
    const left = adv.enemies.filter(e => e.wave).length + w.todo.length;
    const boss = adv.enemies.find(e => e.boss);
    $('waveBox').classList.remove('hide');
    $('waveBox').innerHTML = boss ? `${boss.name} <span class="hpbar big"><i style="width:${Math.max(0, boss.hp / boss.max * 100)}%"></i></span>` : `Wave ${w.n} · ${left} left`;
  } else $('waveBox').classList.add('hide');
  const lost = state.lost;
  if (lost) {
    const d = new THREE.Vector3(lost.x - camera.position.x, 0, lost.z - camera.position.z);
    let rel = Math.atan2(-d.x, -d.z) - player.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    $('lostBox').classList.remove('hide');
    $('lostBox').innerHTML = `Lost bag <span class="arrow" style="display:inline-block;transform:rotate(${-rel}rad)">↑</span> ${Math.round(d.length())} m`;
  } else $('lostBox').classList.add('hide');
}

// the weapon in your hand
const held = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.5, depthTest: false, fog: false }));
held.renderOrder = 20; held.position.set(0.36, -0.3, -0.62); held.rotation.set(0, -0.35, 0.15); camera.add(held);
const heldTex = {};
let heldId = null;
function updateHeld(dt) {
  const id = profile.gear.weapon;
  held.visible = !!id && playing && launchT < 0;
  if (id && id !== heldId) {
    heldId = id;
    if (!heldTex[id]) { const t = new THREE.TextureLoader().load(icon(id)); t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; heldTex[id] = t; }
    held.material.map = heldTex[id]; held.material.needsUpdate = true;
  }
  swingT = Math.max(0, swingT - dt);
  const k = swingT > 0 ? Math.sin((1 - swingT / 0.3) * Math.PI) : 0;
  held.rotation.z = 0.15 + k * 1.1; held.position.x = 0.36 - k * 0.12; held.position.y = -0.3 + k * 0.08;
}

// ---------------- picking a world ----------------
bootWilds();
let picked = 'mars';
try { picked = planetById(localStorage.getItem(LAST_KEY) || 'mars').id; } catch (e) { }
if (PLANETS.some(p => p.id === params.get('world'))) picked = params.get('world');
function hasSave(id) { try { return !!localStorage.getItem(saveKey(id)); } catch (e) { return false; } }
for (const p of PLANETS) if (hasSave(p.id)) profile.visited[p.id] = true;
if (params.has('all')) for (const p of PLANETS) profile.visited[p.id] = true;
const unlocked = (id) => id === 'mars' || !!profile.visited[id];
function renderWorlds() {
  const box = $('worlds'); box.innerHTML = '';
  for (const p of PLANETS) {
    if (p.wild && !profile.visited[p.id]) continue;
    const w = worldParams(p.id);
    const b = document.createElement('button');
    b.className = 'world' + (p.id === picked ? ' on' : '');
    const sw = [w.sky.horizon, w.sky.top].map(c => '#' + c.toString(16).padStart(6, '0'));
    const ground = (w.pal.redTop || ['#c4562a'])[0];
    const lockTxt = unlocked(p.id) ? (hasSave(p.id) ? `<span class="sv">wave ${wavesOn(p.id)}/${LAST_WAVE}</span>` : '') : '<span class="lk">locked</span>';
    b.innerHTML = `<span class="sw" style="background:linear-gradient(${sw[1]},${sw[0]} 62%,${ground} 62%)"><i style="background:#${w.sky.sun.toString(16).padStart(6, '0')}"></i></span><span class="nm">${p.name}</span>${lockTxt}`;
    b.onclick = () => { picked = p.id; renderWorlds(); };
    box.appendChild(b);
  }
  const p = planetById(picked), r = p.real;
  $('facts').innerHTML = `<h3>${p.name}</h3><p class="blurb">${p.blurb}</p><dl>
    <dt>Gravity</dt><dd>${gravityWords(r.gravity, r.gravityGuess)}. ${jumpWords(r.gravity)}</dd>
    <dt>Temperature</dt><dd>${tempWords(p)}</dd>
    <dt>Sun</dt><dd>${starWords(p)}</dd>
    <dt>How far</dt><dd>${distanceWords(p)}</dd>
    <dt>Time</dt><dd>${r.yearText}</dd>
    <dt>In the sky</dt><dd>${p.sky}</dd>
    <dt>Rare finds</dt><dd>${p.rare.map(x => x.why).join(' ')}</dd></dl>`;
  const saved = hasSave(picked);
  const mw = mode === 'creative' ? ' (Creative)' : mode === 'hc' ? ' (Hardcore)' : '';
  $('playBtn').textContent = !unlocked(picked) ? 'Locked: fly here from your ship\'s star map' : saved ? `Keep playing on ${p.name}${mw}` : `Land on ${p.name}${mw}`;
  document.querySelectorAll('#modeRow button').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
  $('modeNote').textContent = MODE_NOTE[mode];
  $('playBtn').disabled = !unlocked(picked);
  const held = rigList().reduce((a, [, r]) => { accrue(r); return a + Object.values(r.store).reduce((x, y) => x + y, 0); }, 0);
  $('titleCoins').textContent = [profile.coins ? `${profile.coins} coins` : '', rigCount() ? `${rigCount()} mining rig${rigCount() > 1 ? 's' : ''} holding ${held} finds` : ''].filter(Boolean).join(' · ');
  $('newBtn').classList.toggle('hide', !saved);
  $('newBtn').textContent = 'Start over'; delete $('newBtn').dataset.armed;
  if (friends) renderFriendsBox();
}
const MODE_NOTE = {
  normal: 'Survival: fix your ship, grow food, fight the waves and fly to the stars.',
  creative: 'Creative: every block, as many as you like. Instant digging, flying and no danger. Its own save, apart from Survival.',
  hc: 'Hardcore: one life, on Hard. If you fall, this world is gone and starts again. Its own save, apart from Survival.',
};
document.querySelectorAll('#modeRow button').forEach(b => b.onclick = () => {
  mode = b.dataset.mode; settings.mode = mode; saveSettings(); waveMode.s = mode === 'hc' ? '_hc' : '';
  renderWorlds();
});
function landOn(id, fresh) {
  if (fresh) try { localStorage.removeItem(saveKey(id)); localStorage.removeItem(saveKey(id) + '-map'); } catch (e) { }
  applyLook(id);
  setupWorld(fresh ? null : loadSave());
}
applyLook(picked);
setupWorld(loadSave());
renderWorlds();
$('worldBtn').onclick = () => { writeSave(); if (inCamp) leaveCampMode(); if (team) leaveTeamMode(); playing = false; $('hud').classList.add('hide'); $('touch').classList.remove('on'); renderWorlds(); openPanel('title'); };
function renderFree() {
  const t = `Free roam: ${profile.free ? 'on' : 'off'}`;
  $('freeBtn').textContent = t; $('freeBtn2').textContent = t;
  $('freeBtn').classList.toggle('on', profile.free); $('freeBtn2').classList.toggle('on', profile.free);
  document.body.classList.toggle('free', profile.free || creative());
  if (!profile.free && !creative() && player) player.fly = false;
}
for (const id of ['freeBtn', 'freeBtn2']) $(id).onclick = () => {
  profile.free = !profile.free; saveProfile(); renderFree();
  toast(profile.free ? 'Free roam on: no air loss, no night creatures, and you can fly (G).' : 'Free roam off.');
};
renderFree();
function start() {
  waveMode.s = mode === 'hc' ? '_hc' : '';
  if (inCamp) leaveCampMode();
  if (team) leaveTeamMode();
  setTimeout(renderLevel, 0);
  if (!look || look.planet.id !== picked || SAVE_KEY !== saveKey(picked)) { if (world && !gameIsOver) writeSave(); landOn(picked, false); }
  const got = accrueAll();
  if (Object.keys(got).length) setTimeout(() => banner('Welcome back!', `Your mining rigs dug ${rigSummary(got)} while you were away. Empty them to collect.`), 600);
  initAudio(); playMusic(look.planet.id);
  playing = true; gameIsOver = false;
  renderFree();
  if (creative()) setTimeout(() => banner('Creative mode', 'Every block is in your bag (' + (TOUCH ? 'Bag' : 'E') + '), as many as you like. Digging is instant. ' + (TOUCH ? 'Tap Fly to fly.' : 'Press G to fly.')), 400);
  else if (hardcore() && !state.stats.time) setTimeout(() => banner('Hardcore', 'One life. If you fall, this world is gone. Good luck!'), 400);
  else if (!creative() && streakInfo().ready && profile.visit && profile.visit.n) setTimeout(() => toast(`Your day ${streakInfo().next} visit gift is ready! Open it in your book (${TOUCH ? 'Book' : 'B'}), Jobs page.`), 2500);
  for (const f of startHooks) f();
  friends.where(picked);
  $('hud').classList.remove('hide');
  $('touch').classList.add('on');
  renderHotbar(); renderGoal();
  resume();
}
$('playBtn').onclick = start;

// ---- Friends' camp: a world everyone shares
function campKit() {
  const kit = { drill: 1, sheet: 20, rock: 60, brick: 24, castle: 24, crystal: 12, ice: 12, metal: 8, lamp: 6, door: 2, window: 6, flag: 1, garden: 2 };
  for (const [k, n] of Object.entries(kit)) give(k, n, true);
}
// ---- team play: the same world for up to 3 friends, with the ship jobs split between them
function teamSize() { return team ? Math.max(1, Math.min(3, friends.team().length)) : 1; }
function myJobs() {
  if (!team) return PARTS;
  const t = friends.team(), n = Math.max(1, Math.min(3, t.length)), me = Math.max(0, t.findIndex(p => p.me));
  return PARTS.filter((p, i) => i % n === me % n);
}
function applyTeamShip(d) {
  if (!state || !team) return;
  let changed = false;
  for (const p of PARTS) if (d[p.id] && !state.fixed[p.id]) { state.fixed[p.id] = true; changed = true; toast(`Your team fitted the ${p.name}!`); }
  if (changed) { world.setStructure(shipNow(state.fixed)); sfx.install(); renderGoal(); writeSave(); }
}
async function enterTeamMode(code, worldId, isNew = false) {
  writeSave();
  code = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  if (code.length < 4) { $('teamNote').textContent = 'A team code has 4 letters.'; return; }
  const me = team = { code, world: worldId };
  applyLook(worldId);
  SAVE_KEY = saveKey(`team-${code}`);
  setupWorld(loadSave());
  closePanels(false);
  const res = await friends.enterCamp({ room: `team-${code}`, coll: `team/${code}/chunks`, info: `team/${code}/info`, onInfo: (id, d) => { if (!team || team !== me) return; if (id === 'ship') applyTeamShip(d); else if (id === 'raid') G.social.onTeamRaid(d); else if (id === 'world' && d.w && d.w !== team.world) { if (team.ready) moveTeam(d.w); else team.moveTo = d.w; } }, max: 3, where: worldId });
  if (team !== me) return;
  me.ready = true;
  if (me.moveTo && res !== 'full') { moveTeam(me.moveTo); return; }
  if (res === 'full') { leaveTeamMode(); toast('That team is full (3 players).'); openPanel('title'); return; }
  if (isNew) friends.setInfo('world', { w: worldId });
  $('worldName').textContent = `${planetById(worldId).name} · team ${code}`;
  document.body.classList.add('teamon');
  initAudio(); playMusic(worldId); playing = true;
  $('hud').classList.remove('hide'); $('touch').classList.add('on');
  renderHotbar(); renderGoal(); resume();
  banner(`Team ${code}`, `Tell your friends the code ${code}. Your jobs: ${myJobs().map(p => p.name).join(', ')}. Everything is shared.`);
  G.track('camp');
}
function moveTeam(w) {
  toast(`This team plays on ${planetById(w).name}. Taking you there.`);
  const c = team.code; leaveTeamMode(); enterTeamMode(c, w);
}
function leaveTeamMode() {
  if (!team) return;
  writeSave(); friends.leaveCamp(); team = null;
  document.body.classList.remove('teamon');
  SAVE_KEY = saveKey(picked); applyLook(picked); setupWorld(loadSave());
  friends.where(picked);
}
$('teamBtn').onclick = () => { $('teamWorld').textContent = planetById(picked).name; $('teamNote').textContent = friends.connected ? '' : 'Team play needs the online version of the game (the Claude link).'; openPanel('teamPanel'); };
$('teamClose').onclick = () => { closePanels(false); openPanel('title'); };
$('teamNew').onclick = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; enterTeamMode(c, picked, true); };
$('teamJoin').onclick = () => enterTeamMode($('teamCode').value, picked);
function enterCampMode() {
  writeSave();
  inCamp = true;
  applyLook('mars');
  SAVE_KEY = saveKey('camp');
  try { localStorage.setItem(LAST_KEY, picked); } catch (e) { }
  setupWorld(loadSave());
  document.title = "Stranded: Friends' camp"; $('worldName').textContent = "Friends' camp";
  document.body.classList.add('camp');
  friends.enterCamp(); G.track('camp');
  initAudio(); playMusic('camp'); playing = true;
  $('hud').classList.remove('hide'); $('touch').classList.add('on');
  renderHotbar(); renderGoal(); resume();
  banner("Friends' camp", friends.canBuild ? 'Everything anyone builds here is saved for everyone. Press T to say hello.' : 'Build together with friends. Press T to say hello.');
}
function leaveCampMode() {
  writeSave();
  friends.leaveCamp(); inCamp = false;
  document.body.classList.remove('camp');
  SAVE_KEY = saveKey(picked); applyLook(picked); setupWorld(loadSave());
  friends.where(picked);
}
let giftTo = null;
function openGift(o) { giftTo = o; openPanel('giftPanel'); }
function renderGift() {
  $('giftTitle').textContent = `Give a gift to ${giftTo ? giftTo.name || 'your friend' : 'your friend'}`;
  const list = $('giftList'); list.innerHTML = '';
  const items = state.order.filter(k => has(k) > 0 && !ITEMS[k].tool);
  if (!items.length) list.innerHTML = '<p class="sub">Your bag is empty.</p>';
  for (const k of items) {
    const row = document.createElement('div'); row.className = 'recipe';
    row.innerHTML = `<img src="${icon(k)}" alt=""><div><div class="nm">${ITEMS[k].name} × ${has(k)}</div></div>`;
    const bs = document.createElement('div'); bs.className = 'rigbtns';
    for (const n of [1, 10]) {
      const b = document.createElement('button'); b.textContent = `Give ${n}`; b.disabled = has(k) < n;
      b.onclick = () => { if (!giftTo || has(k) < n) return; if (friends.sendGift(giftTo, k, n)) { G.track('gift'); take(k, n); sfx.coin(); toast(`You gave ${n} ${ITEMS[k].name} to ${giftTo.name || 'your friend'}.`); writeSave(); renderGift(); } else toast('Gifts need the game opened from its claude.ai link.'); };
      bs.appendChild(b);
    }
    row.appendChild(bs); list.appendChild(row);
  }
}
function renderChat() { if (chat) chat.renderPanel(); }
friends = createFriends({ suit: () => profile.suit || null,
  scene, world: () => world, player: () => player, toast: (t) => toast(t),
  whereNow: () => (inCamp ? 'camp' : playing ? look.planet.id : 'title'),
  itemOk: (k) => !!ITEMS[k] && !ITEMS[k].tool && !ITEMS[k].part && !ITEMS[k].weapon && !ITEMS[k].shield && !ITEMS[k].tier,
  gotGift: (k, n, from) => { if (!inCamp) return; give(k, n, true); sfx.catch(); banner('A gift!', `${from} gave you ${n} ${ITEMS[k].name}.`); writeSave(); },
  onChat: () => { },                 // chat lines are shown by chat.js
  hidden: (k) => !!chat && chat.hidden(k), clean: (t) => (chat ? chat.clean(t) : ''),
  onLobby: () => renderFriendsBox(),
  onTeam: () => { if (team && state) renderGoal(); },
});
chat = createChat({ friends, toast: (t) => toast(t), sfx, phrases: PHRASES, touch: TOUCH,
  place: () => (race.active ? 'race' : inCamp ? 'camp' : team ? 'team-' + team.code : playing && look ? look.planet.id : 'title'),
  placeName: (w) => { const p = planetById(w); return p ? `on ${p.name}` : ''; },
  inCamp: () => inCamp, openPanel: (id) => openPanel(id), closePanels: () => closePanels(),
  myPos: () => (player ? player.pos : null), posOf: (k, peer) => friends.posOf(k, peer),
});
async function renderFriendsBox() {
  const list = await friends.lobbyList();
  const wn = (w) => (w === 'camp' ? "in the Friends' camp" : w === 'title' ? 'on the title screen' : w === 'race' ? 'racing' : planetById(w) ? `on ${planetById(w).name}` : 'playing');
  $('friendsBox').innerHTML = !friends.connected ? '' : list.length ? `<b>Friends online (${list.length})</b>` + list.map(f => `<div>${f.name.replace(/[&<>]/g, '')} <span>${wn(f.w)}</span></div>`).join('') : '<b>Friends online</b><div><span>Nobody else right now.</span></div>';
}
if (TEST_BUILD) { chat.open = () => toast('Chat is off in this test version.'); chat.talk = () => { }; document.body.classList.add('testbuild'); }
pets = createPets({ scene, player: () => player, world: () => world, give: (k, n) => give(k, n, true), addCoins: (n) => { profile.coins += n; saveProfile(); renderStatus(); }, fillAir: () => { state.air = MAX_AIR; }, toast: (t) => toast(t), sfx, hidden: () => !playing || race.active });
const GOLDS = [0xffd54a, 0xfff3a0, 0xffb347, 0xffffff].map(c => new THREE.Color(c));
hooks = createHooks({ give: (k, n) => give(k, n, true), toast: (t) => toast(t), banner: (a, b) => banner(a, b), sfx, ITEMS, icon,
  burst: () => { if (!player) return; for (let k = 0; k < 3; k++) bits.burst(player.pos.x - 0.5 + (Math.random() - 0.5) * 2, player.pos.y + 0.8, player.pos.z - 0.5 + (Math.random() - 0.5) * 2, GOLDS); },
  onChange: () => { renderLevel(); } });
// ---- treasures to collect, and suits you win for full sets
function unlockSuit(k, why) {
  profile.owned = profile.owned || {};
  if (profile.owned['suit_' + k]) return;
  profile.owned['suit_' + k] = 1; saveProfile();
  setTimeout(() => { banner(`New suit: ${SUITS[k].name}!`, `${why} Wear it from the Looks page in your book (B).`); sfx.win(); }, 2600);
}
treasures = createTreasures({ get profile() { return profile; }, save: saveProfile, world: () => look.planet.id,
  onFind: (t, n, of, setDone, allDone) => {
    sfx.catch(); setTimeout(() => sfx.coin(), 250);
    if (player) for (let k = 0; k < 4; k++) bits.burst(player.pos.x - 0.5 + (Math.random() - 0.5) * 2, player.pos.y + 0.8, player.pos.z - 0.5 + (Math.random() - 0.5) * 2, GOLDS);
    profile.coins += 40; renderStatus(); G.track('treasure');
    banner(`Treasure: ${t.name}!`, `${n} of ${of} on ${planetById(t.world).name}. +40 coins. ${t.fact}`);
    if (setDone) unlockSuit(TREASURES[t.world].suit, `You found every treasure on ${planetById(t.world).name}.`);
    if (allDone) unlockSuit('gold', 'You found every treasure on every world!');
  } });
let wasWaiting = null;
setInterval(() => { if (!hooks || !playing) return; const w = hooks.waiting(); if (w && wasWaiting === false) toast(hooks.chestReady() ? 'A free chest is ready! Press R (Prizes) to open it.' : 'You have a free spin! Press R (Prizes).'); wasWaiting = w; renderLevel(); }, 20000);
function renderLevel() {
  if (!hooks) return;
  const h = hooks.h;
  $('lvNum').textContent = `Lv ${h.lv}`;
  $('lvFill').style.width = `${Math.min(100, h.xp / hooks.need(h.lv) * 100)}%`;
  const w = hooks.waiting();
  $('prizeBtn').classList.toggle('ready', w); $('tPrize').classList.toggle('ready', w);
}
function openPrizes() { if (launchT < 0 && !race.active) openPanel('prizePanel'); }
$('prizeBtn').onclick = openPrizes;
quests = createQuests({ toast: (t) => toast(t), banner: (a, b) => banner(a, b), give: (k, n) => give(k, n, true), sfx, points: (n) => season.add(n) });

// ---- getting out of deep holes
let upTold = false;
// how far the ground around you (5 x 5 blocks) is above your feet
function groundAbove() {
  const x0 = Math.floor(player.pos.x), z0 = Math.floor(player.pos.z);
  let top = -1;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) top = Math.max(top, world.surfaceY(x0 + dx, z0 + dz));
  return top + 1 - Math.floor(player.pos.y + 0.01);
}
// ---- Find ship: a tall light over the ship, glowing arrows on the ground, and the top arrow pointing home
let findT = 0, missionT = 0;
const shipBeam = (() => {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0x7dff9a, transparent: true, opacity: 0.45, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 160, 12, 1, true), mat);
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 160, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x7dff9a, transparent: true, opacity: 0.14, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  core.position.y = glow.position.y = 80; g.add(core, glow); g.userData.mat = mat;
  g.visible = false; scene.add(g); return g;
})();
const trail = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#7dff9a'; x.strokeStyle = '#0b3a1a'; x.lineWidth = 4;
  x.beginPath(); x.moveTo(32, 6); x.lineTo(56, 40); x.lineTo(42, 40); x.lineTo(42, 58); x.lineTo(22, 58); x.lineTo(22, 40); x.lineTo(8, 40); x.closePath(); x.fill(); x.stroke();
  const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const out = [];
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), mat); m.rotation.order = 'YXZ'; m.visible = false; scene.add(m); out.push(m); }
  return out;
})();
function findShip() {
  if (!playing || inCamp || race.active) return;
  findT = findT > 0 ? 0 : 60;
  if (findT) { sfx.scan(); toast(says('Follow the green arrows and the green light to your ship.') + (TOUCH ? ' Tap Find ship again to stop.' : ' Press N again to stop.')); }
  else toast('Ship finder off.');
}
function updateFinder(dt) {
  if (!playing || inCamp) { shipBeam.visible = false; trail.forEach(t => t.visible = false); return false; }
  findT = Math.max(0, findT - dt);
  const d = new THREE.Vector3(SHIP_CENTER.x - player.pos.x, 0, SHIP_CENTER.z - player.pos.z), dist = d.length();
  if (findT > 0 && dist < 6) { findT = 0; toast('You found your ship!'); sfx.cleared && sfx.cleared(); }
  // the light over the ship is on while finding it, and on its own at night when you are far away
  shipBeam.visible = findT > 0 || (adv.isDark() && dist > 20);
  shipBeam.position.set(SHIP_CENTER.x, SHIP_BASE, SHIP_CENTER.z);
  shipBeam.userData.mat.opacity = (findT > 0 ? 0.55 : 0.3) + Math.sin(clock.elapsedTime * 4) * 0.12;
  $('findBtn').classList.toggle('on', findT > 0);
  if (findT <= 0) { trail.forEach(t => t.visible = false); return false; }
  // glowing arrows on the ground leading home
  d.normalize();
  const yaw = Math.atan2(d.x, d.z), shift = (clock.elapsedTime * 2.5) % 2.5;
  trail.forEach((t, i) => {
    const s = 2 + i * 2.5 + shift;
    if (s > dist - 2) { t.visible = false; return; }
    const x = player.pos.x + d.x * s, z = player.pos.z + d.z * s;
    let y = world.surfaceY(Math.floor(x), Math.floor(z)) + 1.06;
    if (y > player.pos.y + 6 || y < player.pos.y - 8) y = Math.floor(player.pos.y) + 0.06;
    t.position.set(x, y, z); t.rotation.set(-Math.PI / 2, 0, 0); t.rotation.y = yaw + Math.PI; t.rotation.x = -Math.PI / 2;
    t.material.opacity = 1; t.visible = true;
  });
  // the top arrow points to the ship
  const box = $('compass'); box.classList.remove('hide');
  box.querySelector('span').textContent = 'Ship';
  let rel = Math.atan2(-d.x, -d.z) - player.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  box.querySelector('.arrow').style.transform = `rotate(${-rel}rad)`;
  $('shipDist').textContent = `${Math.round(dist)} m`;
  return true;
}
// one short line at the top that always says what to do now
// ---- the final mission: antimatter to cross to another galaxy
function finalSteps() {
  const f = profile.final || {}, made = (k) => (f[k] || 0) > 0 || has(k) > 0;
  const am = (f.antimatter || 0) >= 2 || has('antimatter') >= 2 || profile.ship.engine >= 4;
  const trap = made('trap') || made('antimatter');
  return [
    { k: 'magnet', done: made('magnet') || trap, head: 'Magnet ring', where: 'Mars', text: 'Dig iron and the rare yellow stone on Mars. Forge a Magnet ring.' },
    { k: 'lens', done: made('lens') || trap, head: 'Focus lens', where: 'The Moon or TRAPPIST-1e', text: 'Make glass and dig sand. Forge a Focus lens.' },
    { k: 'coldcore', done: made('coldcore') || trap, head: 'Cold core', where: 'Europa', text: 'Dig salt and ice on Europa. Forge a Cold core.' },
    { k: 'heatshield', done: made('heatshield') || trap, head: 'Heat shield', where: 'Proxima b or LHS 1140 b', text: 'Dig black rock and gold. Forge a Heat shield.' },
    { k: 'trap', done: trap, head: 'Antimatter trap', where: 'Any Forge', text: 'Put the four parts together into an Antimatter trap.' },
    { k: 'powercrystal', done: made('powercrystal') || am, head: 'Power crystals', where: 'Any world', text: 'Forge Power crystals from purple crystals and Gems.' },
    { k: 'antimatter', done: am, head: '2 Antimatter cells', where: 'Any Forge', text: 'Each cell needs a trap, a power crystal and a dragon scale. Make 2.' },
    { k: 'drive', done: profile.ship.engine >= 4, head: 'Galaxy drive', where: 'Star map (M)', text: 'Fit the Galaxy drive to your ship.' },
    { k: 'fly', done: !!profile.galaxyDone, head: 'Fly to Andromeda', where: 'Star map (M)', text: 'Cross 2.5 million light years to a new galaxy.' },
  ];
}
function finalLine() {
  const st = finalSteps(), n = st.filter(s => s.done).length, next = st.find(s => !s.done);
  return next ? `Step ${n + 1} of ${st.length}: ${next.text}` : 'Done! You reached the Andromeda galaxy.';
}
function renderMission() {
  const el = $('mission');
  if (!playing || inCamp || station || visiting || race.active || !state) { el.classList.add('hide'); return; }
  let txt, head;
  if (findT > 0) { head = 'Going home'; txt = 'Follow the green arrows to your ship.'; }
  else if (!state.won) {
    const n = PARTS.filter(p => state.fixed[p.id]).length;
    head = `Mission ${Math.min(4, n + 1)} of 4: fix your ship`;
    txt = stepNow().text.split(/(?<=[.!?])\s/)[0];
  } else if (!profile.galaxyDone && !adv.wave && (profile.final || wavesOn(look.planet.id) >= 10) && (wavesOn(look.planet.id) >= LAST_WAVE || Math.floor(Date.now() / 12000) % 2 === 0)) {
    if (!profile.finalIntro) { profile.finalIntro = 1; saveProfile(); banner('The final mission', 'Build antimatter fuel and fly to another galaxy! Mine special minerals on different worlds and forge them into parts. Open your book (B), Final mission page, to see each step.'); }
    const st = finalSteps(), n = st.filter(x => x.done).length; head = `Final mission ${n + 1} of ${st.length}`; txt = finalLine().replace(/^Step \d+ of \d+: /, ''); }
  else { head = `Mission: wave ${wavesOn(look.planet.id) + 1} of ${LAST_WAVE}`; txt = nextTip().split(/(?<=[.!?])\s/)[0]; }
  el.classList.remove('hide');
  el.innerHTML = `<b>${head}</b><span>${says(txt)}</span>`;
}
$('findBtn').onclick = () => findShip();
$('mapBtnL').onclick = () => { if (launchT < 0) openPanel('landPanel'); };
$('signSave').onclick = () => signs.save();
$('signText').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); signs.save(); } else if (e.key === 'Escape') closePanels(); });
$('landIn').onclick = () => { land.zoomBy(1); renderLand(); };
$('landOut').onclick = () => { land.zoomBy(-1); renderLand(); };
if (TOUCH) $('findBtn').textContent = 'Find ship';
function backToTop() {
  if (!playing || groundAbove() < 2) { toast('You are already at the top.'); return; }
  // stand on the highest ground close by (your own hole is lower, so this lands you beside it)
  const x0 = Math.floor(player.pos.x), z0 = Math.floor(player.pos.z);
  let best = null;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const y = world.surfaceY(x0 + dx, z0 + dz); if (!best || y > best.y || (y === best.y && Math.abs(dx) + Math.abs(dz) < best.d)) best = { x: x0 + dx, z: z0 + dz, y, d: Math.abs(dx) + Math.abs(dz) }; }
  player.pos.x = best.x + 0.5; player.pos.z = best.z + 0.5; player.pos.y = best.y + 1.05; player.vel.y = 0;
  bits.puff(player.pos.x, player.pos.y, player.pos.z, ['#ffffff', '#ffe9a8']);
  sfx.craft(); toast('Back on top!');
}
$('upBtn').onclick = () => backToTop();
if (TOUCH) $('upBtn').textContent = '⬆ Back to the top';
// ---- lamps really light up the ground round them at night (the 6 nearest)
const LAMP_LIGHTS = [];
for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffffff, 0, 14, 1.4); l.castShadow = false; scene.add(l); LAMP_LIGHTS.push(l); }
const LAMP_COL = {};
let lampT = 0;
function lampColour(id) {
  if (id in LAMP_COL) return LAMP_COL[id];
  let c = null;
  if (id === B.LAMP) c = 0xc890ff;
  else if (id === B.GLASS_ON) c = null;
  else { for (const [col, item] of FAMILY_ITEMS.lamp || []) if (ITEMS[item] && ITEMS[item].block === id) c = new THREE.Color(COLOUR[col].hex).getHex(); }
  return (LAMP_COL[id] = c);
}
function updateLampLights(dt, day) {
  lampT -= dt;
  if (lampT <= 0) {
    lampT = 0.6;
    const found = [], px = player.pos.x, py = player.pos.y, pz = player.pos.z;
    for (const [k, ed] of world.edits) {
      const [cx, cz] = k.split(',').map(Number);
      if (Math.abs(cx * CS + 8 - px) > 34 || Math.abs(cz * CS + 8 - pz) > 34) continue;
      for (const [i, id] of ed) {
        const c = lampColour(id); if (c == null) continue;
        const x = cx * CS + (i % CS), z = cz * CS + (Math.floor(i / CS) % CS), y = Math.floor(i / (CS * CS));
        const d = (x - px) ** 2 + (y - py) ** 2 + (z - pz) ** 2; if (d > 30 * 30) continue;
        found.push([d, x, y, z, c]);
      }
    }
    found.sort((a, b) => a[0] - b[0]);
    LAMP_LIGHTS.forEach((l, j) => { const f = found[j]; l.userData.on = !!f; if (f) { l.position.set(f[1] + 0.5, f[2] + 0.5, f[3] + 0.5); l.color.setHex(f[4]); } });
  }
  const k = 0.35 + 1.9 * (1 - day);
  const fast = settings.quality === 'low';
  for (const l of LAMP_LIGHTS) { l.visible = !fast && !!l.userData.on; l.intensity = l.userData.on ? k * 3.4 : 0; }
}
// ---- the ship's lights: red on the left, green on the right, a white blink on top
const shipLights = (() => {
  const dot = (col, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'); const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv); })(), color: col, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.set(s, s, 1); scene.add(sp); return sp; };
  return { red: dot(0xff3020, 1.4), green: dot(0x30ff60, 1.4), top: dot(0xffffff, 2.2), box: null, t: 0, key: '' };
})();
function updateShipLights(dt) {
  const L = shipLights; L.t += dt;
  const show = playing && !race.active && !shipMesh && world && world.structure.size > 0;
  for (const k of ['red', 'green', 'top']) L[k].visible = show;
  if (!show) return;
  const key = look.planet.id + world.structure.size;
  if (L.key !== key) {
    L.key = key; let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (const k of world.structure.keys()) { const p = k.split(',').map(Number); if (Math.hypot(p[0] - SHIP_CENTER.x, p[2] - SHIP_CENTER.z) > 9) continue; for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i]); b[i] = Math.max(b[i], p[i]); } }
    L.box = { a, b };
  }
  const { a, b } = L.box, cz = (a[2] + b[2] + 1) / 2, cx = (a[0] + b[0] + 1) / 2;
  L.red.position.set(a[0] - 0.2, a[1] + 1.5, cz); L.green.position.set(b[0] + 1.2, a[1] + 1.5, cz); L.top.position.set(cx, b[1] + 1.3, cz);
  const blink = (L.t % 1.4) < 0.12;
  L.top.material.opacity = blink ? 1 : 0.05;
  L.red.material.opacity = L.green.material.opacity = 0.75 + 0.25 * Math.sin(L.t * 2);
}
// ---- a sparkle lying on the ground somewhere near you: walk to it to pick up a treasure
const sparkle = (() => {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: 0xfff0a0 }));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 14, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe080, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 7; g.add(gem, beam); g.visible = false; scene.add(g);
  return { g, gem, beam, on: false, t: 0, wait: 20 };
})();
function updateSparkle(dt) {
  const S = sparkle;
  const can = playing && !inCamp && !race.active && state.won !== undefined && treasures && launchT < 0;
  if (!can) { S.g.visible = false; return; }
  if (!S.on) {
    S.wait -= dt;
    if (S.wait > 0 || !treasures.groundLeft()) return;
    const a = Math.random() * Math.PI * 2, r = 22 + Math.random() * 26;
    const x = Math.floor(player.pos.x + Math.cos(a) * r), z = Math.floor(player.pos.z + Math.sin(a) * r);
    if (Math.hypot(x - SHIP_CENTER.x, z - SHIP_CENTER.z) < 8) return;
    const y = world.surfaceY(x, z);
    if (look.terrain.sea && y < look.terrain.sea && look.terrain.liquid) return;
    S.g.position.set(x + 0.5, y + 1, z + 0.5); S.on = true; S.t = 0; S.g.visible = true;
    toast('Something is sparkling nearby. Look for the light!');
    return;
  }
  S.t += dt;
  S.gem.rotation.y += dt * 2; S.gem.position.y = 0.45 + Math.sin(S.t * 3) * 0.12;
  S.beam.material.opacity = 0.25 + Math.sin(S.t * 4) * 0.1;
  const d = Math.hypot(player.pos.x - S.g.position.x, player.pos.z - S.g.position.z);
  if (d > 110) { S.on = false; S.g.visible = false; S.wait = 30; return; }
  if (d < 1.6 && Math.abs(player.pos.y - S.g.position.y) < 2.5) {
    S.on = false; S.g.visible = false; S.wait = 150 + Math.random() * 120;
    bits.burst(S.g.position.x - 0.5, S.g.position.y, S.g.position.z - 0.5, GOLDS);
    treasures.ground();
  }
}
// ---- extra looks: sunsets, auroras, weather, footprints, lava
function updateLooks(dt) {
  const id = look.planet.id;
  updateSparkle(dt);
  const sk = sunset.update(camera.position, adv.sunDir, !inCamp || true);
  if (sk > 0.05) { scene.fog.color.set(fogBase).lerp(new THREE.Color(0xd8704a), sk * 0.35); } 
  // Mars: tan day sky with a blue sun glow, far mountains, dust devils on sunny days
  const marsy = id === 'mars' && !race.active;
  const day = adv.daylight ?? 1, storm = !!(state.storm && state.storm.on);
  daySky.update(camera.position, adv.sunDir, day, marsy);
  farHills.update(camera.position, scene.fog.color, !race.active && ['mars', 'proxima', 'trappist1e', 'lhs1140b', 'tide', 'ring', 'glass'].includes(id));
  devils.update(dt, player.pos, (x, z) => world.surfaceY(x, z), marsy && !storm && playing ? Math.max(0, day * 1.4 - 0.4) : 0);
  // floating bits, shooting stars, ground haze, colour grade, lamp and ship lights
  const moteKind = race.active ? null : id === 'mars' ? 'dust' : id === 'proxima' ? 'ember' : id === 'moon' ? null : 'ice';
  motes.update(dt, camera.position, moteKind, id === 'mars' ? (storm ? 0.2 : 0.4 + 0.6 * day) : 0.4 + 0.6 * (1 - day));
  shooting.update(dt, camera.position, !race.active && day < 0.3 && look.sky.stars > 0.3 && !storm);
  hazeU.uHaze.value = race.active ? 0 : ({ mars: 0.5, europa: 0.25, proxima: 0.4, trappist1e: 0.45, lhs1140b: 0.4, moon: 0, glass: 0.35, tide: 0.4, ring: 0.45 }[id] ?? 0) * (storm ? 1.4 : 1);
  hazeU.uHazeTop.value = look.terrain.sea ? look.terrain.sea + 4 : 29;
  { const n = 1 - day, sk = adv.sunDir.y > -0.1 && adv.sunDir.y < 0.2 ? 1 - Math.abs(adv.sunDir.y - 0.05) / 0.15 : 0;
    grade.uniforms.uTint.value.set(1.02 - 0.12 * n + 0.06 * Math.max(0, sk), 1.0 - 0.05 * n, 0.98 + 0.12 * n - 0.06 * Math.max(0, sk));
    grade.uniforms.uSat.value = race.active ? 1.1 : 1.14 - 0.12 * n; }
  updateLampLights(dt, day);
  updateShipLights(dt);
  // high clouds where there is air; plumes on Europa
  const air = look.planet.real.air;
  const cloudK = air === 'none' || race.active ? 0 : (id === 'mars' ? 0.3 : 0.5) * (0.2 + 0.8 * day) * (storm ? 0.3 : 1);
  clouds.update(dt, camera.position, cloudK, id === 'mars' ? 0xe4eeff : id === 'proxima' ? 0xffd8cc : 0xffffff);
  plumes.update(dt, (x, z) => world.surfaceY(x, z), id === 'europa' && !race.active);
  const icy = id === 'europa' || id === 'lhs1140b' || id === 'moon';
  aurora.update(dt, camera.position, icy ? (adv.isDark() ? 1 : 0.35) * (id === 'moon' ? 0.6 : 1) : 0);
  // weather comes and goes
  weatherT -= dt;
  if (weatherT <= 0) { weatherOn = !weatherOn; weatherT = weatherOn ? 70 + Math.random() * 60 : 90 + Math.random() * 120; }
  const kind = id === 'mars' ? (state.storm && state.storm.on ? 'dust' : null)
    : id === 'europa' || id === 'lhs1140b' ? 'snow' : id === 'trappist1e' ? 'rain' : id === 'proxima' ? 'dust' : null;
  weather.set(kind, kind === 'dust' && id === 'mars' ? 1 : weatherOn || params.has('weather') ? 1 : 0);
  weather.update(dt, camera.position, null);
  prints.update(dt);
  // lava hurts
  if (look.terrain.lava && playing && player.pos.y + 0.3 < lavaSea.level && !profile.free && !creative()) { lavaT -= dt; if (lavaT <= 0) { lavaT = 0.6; adv.hurt(2, 'lava'); } }
}
let lavaT = 0;
// ---- the camera: you look through your pilot's eyes (the classic view, the default since Version 40).
// Y (or View on phones) moves the camera over your right shoulder so you watch your pilot dig, fight and walk.
const eyeV = new THREE.Vector3();      // where your eyes are
const rayO = new THREE.Vector3();      // where the aim line starts (the camera)
let rayT0 = 0;                         // how far along the aim line your eyes are
let behind = params.has('eyes') ? false : params.has('shoulder') || settings.view === 'behind';
let body = null, bodySuit = null, camDist = 4.1, digPh = 0, fightT = 0, digPose = 0;
function toggleView() {
  if (!playing || race.active) return;
  behind = !behind; settings.view = behind ? 'behind' : 'eyes'; saveSettings();
  toast(behind ? `Camera over your shoulder. ${TOUCH ? 'Tap View' : 'Press Y'} to look through your eyes.` : `Looking through your eyes. ${TOUCH ? 'Tap View' : 'Press Y'} to see yourself again.`);
}
const camR = new THREE.Vector3(), camWant = new THREE.Vector3(), camTo = new THREE.Vector3();
function showingBody() { return (behind || photoBody) && playing && launchT < 0 && !race.active; }
let photoBody = false;
// move the camera back over the shoulder, never through walls
function placeCam(dt, dir) {
  rayO.copy(eyeV); rayT0 = 0;
  if (!showingBody()) return;
  const want = player.rover ? 4.6 : 4.1, side = player.rover ? 0 : 0.95;
  camR.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const head = camWant.copy(eyeV); head.y += 0.18;
  camTo.copy(camR).multiplyScalar(side).addScaledVector(dir, -want); camTo.y += 0.7;
  const len = camTo.length(); camTo.divideScalar(len);
  const wall = world.raycast(head, camTo, len + 0.4);
  const room = wall ? Math.max(0.35, wall.t - 0.3) : len;
  const goal = Math.min(len, room) / len * want;
  camDist = goal < camDist ? goal : camDist + (goal - camDist) * Math.min(1, dt * 4);   // snap in, ease out
  const f = camDist / want;
  camera.position.copy(head).addScaledVector(camTo, len * f);
  camera.updateMatrixWorld();
  rayO.copy(camera.position);
  rayT0 = Math.max(0, camWant.copy(eyeV).sub(rayO).dot(dir));
}
// the tool in your pilot's hand is made from its picture, one little cube per pixel
const handTools = {};
function handTool(id) {
  if (handTools[id] !== undefined) return handTools[id];
  handTools[id] = null;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d');
    x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, 16, 16);
    const d = x.getImageData(0, 0, 16, 16).data, px = [];
    let gi = 0, gj = 15, gk = -99;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      if (d[(j * 16 + i) * 4 + 3] < 128) continue;
      px.push([i, j]); if (j - i > gk) { gk = j - i; gi = i; gj = j; }
    }
    const S = 0.85 / 16, mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(S * 1.8, S, S), new THREE.MeshLambertMaterial(), px.length);
    const m = new THREE.Matrix4(), col = new THREE.Color();
    px.forEach(([i, j], n) => {
      const u = i - gi - 1, v = j - gj + 1;
      m.makeTranslation(0, -v * S, u * S); mesh.setMatrixAt(n, m);
      const k = (j * 16 + i) * 4; col.setRGB(d[k] / 255, d[k + 1] / 255, d[k + 2] / 255, THREE.SRGBColorSpace); mesh.setColorAt(n, col);
    });
    mesh.rotation.x = Math.PI * 0.75;   // the handle runs along the arm, the head at the far end
    mesh.castShadow = true;
    const g = new THREE.Group(); g.add(mesh); g.position.set(0, -8.6 / 16, 0.02);
    handTools[id] = g;
  };
  img.src = icon(id);
  return null;
}
let handNow = null;
function bestTool() { let b = null; for (const k in state.inv) if (ITEMS[k].tool && (!b || ITEMS[k].tier > ITEMS[b].tier)) b = k; return b; }
function updateBody(dt) {
  const want = profile.suit || 'sand';
  if (!body || bodySuit !== want) { if (body) scene.remove(body); body = makePilot(want); bodySuit = want; handNow = null; body.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(body); }
  const show = showingBody() && camDist > 0.8;
  body.visible = show;
  held.visible = held.visible && !showingBody();
  if (!show) return;
  const rig = body.userData.rig;
  const sp = Math.hypot(player.vel.x, player.vel.z);
  body.position.set(player.pos.x, player.pos.y + (player.rover ? 0.45 : 0) + (mounts.riding ? 1.1 : 0), player.pos.z);
  body.rotation.y = player.yaw + Math.PI;
  animate(body, clock.elapsedTime, player.rover ? 0 : Math.min(1, sp / 4));
  // what is in your hand: your weapon when fighting, your best digging tool the rest of the time
  const fighting = mouse.left && aim && aim.kind === 'enemy' && (!hit || aim.t < hit.t);
  if (fighting) fightT = 1.2; else fightT = Math.max(0, fightT - dt);
  const holdId = fightT > 0 && profile.gear.weapon ? profile.gear.weapon : bestTool() || profile.gear.weapon;
  const tool = holdId ? handTool(holdId) : null;
  if (tool !== handNow) { if (handNow) rig.armL.remove(handNow); if (tool) rig.armL.add(tool); handNow = tool; }
  // digging: wind up, then chop down, landing each time a chip flies off the block
  const digging = dig.on && !dig.denied && hit && BLOCKS[hit.id].breakable;
  const busy = digging || fighting || swingT > 0;
  digPose += ((busy ? 1 : 0) - digPose) * Math.min(1, dt * 12);
  if (busy) digPh = (digPh + dt / 0.34) % 1;
  else digPh = 0;
  const p = digPh, down = p < 0.55 ? 0 : (p - 0.55) / 0.45;     // slow lift, fast chop
  const lift = p < 0.55 ? Math.sin(p / 0.55 * Math.PI / 2) : 1 - down * down;
  const look = THREE.MathUtils.clamp(player.pitch, -1.2, 0.8);
  const armA = -0.9 - lift * 1.7 + look * 0.55;                    // up over the head, then down in front
  const wrist = -1.15 + digPose * (0.35 - lift * 0.5);
  rig.armL.rotation.x = rig.armL.rotation.x * (1 - digPose) + armA * digPose;
  rig.armL.rotation.z = -0.05 - digPose * 0.12;   // armL is the pilot's own right hand
  if (handNow) handNow.rotation.x = wrist;
  if (digPose > 0.01) {
    rig.armR.rotation.x = rig.armR.rotation.x * (1 - digPose) + (-0.7 + look * 0.4 - lift * 0.25) * digPose;   // the other hand helps
    rig.armR.rotation.z = 0.05 + digPose * 0.25;
  }
  // lean into the swing, and look where you aim
  body.rotation.x = 0;
    rig.head.rotation.x = -look * 0.6 + rig.head.rotation.x * 0.3;
  if (!player.onGround && !player.rover && !player.fly) { rig.legL.rotation.x = -0.5; rig.legR.rotation.x = 0.25; }
  if (rig.antTip) rig.antTip.rotation.z = Math.sin(clock.elapsedTime * 6) * 0.15 * (busy ? 1 : 0.3);
}
// ---- the Rover: hop in and drive. It climbs one block at a time and goes about three times walking speed.
let roverM = null, roverLookNow = null;
if (profile.rover) document.body.classList.add('hasrover');
function toggleRover() {
  if (!playing || race.active || panelOpen()) return;
  if (mach.riding()) { mach.getOff(); return; }
  if (!profile.rover) { toast(state.won ? 'Make a Rover in your bag first (E).' : 'Fix your ship first. Then you can make a Rover.'); return; }
  if (player.fly) return;
  player.rover = !player.rover;
  if (player.rover) {
    if (!roverM) { roverM = makeRover(profile.roverLook || 'sun'); roverLookNow = profile.roverLook || 'sun'; scene.add(roverM); }
    roverM.visible = true; sfx.engineStart();
    toast(TOUCH ? 'Driving! Push the pad up to go, left and right to turn. Tap Drive to get out.' : 'Driving! W to go, S to back up, A and D to turn. V to get out.');
    G.track('drive');
  } else { if (roverM) roverM.visible = false; toast('You hopped out of the Rover.'); }
}
function updateRover(dt) {
  if (roverM && roverLookNow !== (profile.roverLook || 'sun')) { scene.remove(roverM); roverM = makeRover(profile.roverLook || 'sun'); roverLookNow = profile.roverLook || 'sun'; scene.add(roverM); roverM.visible = false; }
  if (!roverM) return;
  if (!player.rover || !playing || race.active) { roverM.visible = false; if (!playing || race.active) player.rover = false; return; }
  roverM.visible = true;
  roverM.position.set(player.pos.x, player.pos.y, player.pos.z);
  roverM.rotation.y = player.yaw;
  const sp = Math.hypot(player.vel.x, player.vel.z);
  for (const w of roverM.userData.rig.wheels) w.rotation.x -= sp * dt * 2.6;
}
// ---- Guided start: a few short steps for a brand-new player
const GUIDE = [
  { text: () => (TOUCH ? 'Drag on the right side of the screen to look around.' : 'Move the mouse to look around. Click the game first if it does not move.'), done: (g) => g.looked > 1.5 },
  { text: () => (TOUCH ? 'Use the round pad on the left to walk.' : 'Walk with W, A, S and D.'), done: (g) => g.walked > 4 },
  { text: () => (TOUCH ? 'Tap Jump to hop up a block.' : 'Press Space to jump.'), done: (g) => g.jumped },
  { text: () => (TOUCH ? 'Aim at a grey rock block and hold Dig.' : 'Aim at a grey rock block and hold the left mouse button to dig it.'), done: () => state.stats.mined > 0 },
  { text: () => (TOUCH ? 'Tap Bag (top right) to see what you have and what you can make.' : 'Press E to open your bag. It shows what you have and what you can make.'), done: (g) => g.bag },
  { text: () => (TOUCH ? 'Pick a block at the bottom and tap Use to place it.' : 'Pick a block with 1 to 9 and right click to place it.'), done: () => state.stats.placed > 0 },
];
const guide = { looked: 0, walked: 0, jumped: false, bag: false, last: null, yaw: 0 };
function updateGuide(dt, ev) {
  const step = profile.guide || 0;
  const box = $('guide');
  if (step >= GUIDE.length || state.won || inCamp || !playing) { box.classList.add('hide'); return; }
  if (Math.abs(player.yaw - guide.yaw) > 0.01) guide.looked += Math.abs(player.yaw - guide.yaw);
  guide.yaw = player.yaw;
  if (guide.last) guide.walked += Math.hypot(player.pos.x - guide.last.x, player.pos.z - guide.last.z);
  guide.last = { x: player.pos.x, z: player.pos.z };
  if (ev && ev.jumped) guide.jumped = true;
  if (!$('bag').classList.contains('hide')) guide.bag = true;
  box.classList.remove('hide');
  box.innerHTML = `<small>Getting started ${step + 1} of ${GUIDE.length}</small><div>${GUIDE[step].text()}</div>`;
  if (GUIDE[step].done(guide)) {
    profile.guide = step + 1; profile.coins += 10; saveProfile(); sfx.coin();
    if (profile.guide >= GUIDE.length) { profile.coins += 40; saveProfile(); banner('You know the basics!', '+100 coins in all. Now follow the goal on the left to fix your ship.'); }
  }
}
// ---- music: each world has its own feel
const MOODS = { mars: 'warm', moon: 'calm', europa: 'ice', proxima: 'warm', trappist1e: 'calm', lhs1140b: 'dark', glass: 'ice', tide: 'calm', ring: 'warm', camp: 'calm', race: 'race' };
aliasable(MOODS);
let moodNow = null;
function playMusic(where) { applySettings(); const m = MOODS[where] || 'calm'; if (m === moodNow) { startMusic(); return; } moodNow = m; setMood(m); restartMusic(); }
// ---- settings
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { } }
function useGlow() { return settings.quality !== 'low' && !race.active; }
function applySettings() {
  setVolume(settings.sound); setMusic(settings.music); if (sounds) sounds.volume(settings.world);
  const q = QUALITY[settings.quality];
  if (!params.get('r')) RENDER_R = q.r;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.px)); renderer.setSize(window.innerWidth, window.innerHeight, false);
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(window.innerWidth, window.innerHeight); }
  scene.fog.near = RENDER_R * CS * 0.35; scene.fog.far = RENDER_R * CS - 4;
}
// ---- for trying the game out: open every world and give the best gear
function unlockAll() {
  if (TEST_BUILD) return;
  profile.testAll = true;
  for (const id of WORLD_ORDER) profile.visited[id] = true;
  profile.ship = { tank: 2, engine: 4 };   // Galaxy drive: Andromeda worlds open too
  profile.owned = profile.owned || {};
  for (const k of Object.keys(LOOKS.suit)) profile.owned['suit_' + k] = 1;   // every suit
  profile.finalIntro = 1;
  profile.gear.weapon = 'sunblade'; profile.gear.shield = 'shadowarmor';
  profile.rover = true; profile.scanner = Math.max(1, profile.scanner || 0);
  profile.coins += 5000; document.body.classList.add('hasrover');
  saveProfile();
  if (state && !state.won) { state.fixed = { patch: true, engine: true, fueltank: true, computer: true, launch: false }; state.won = true; state.arrived = true; world.setStructure(shipNow(state.fixed)); }
  give('fuelcell', 12, true); give('gem', 5, true); give('scale', 3, true);
  // enough of each special mineral to try every final mission forge step
  for (const [k, n] of Object.entries({ iron: 12, yellowstone: 3, glass: 6, sand: 8, salt: 6, ice: 12, blackrock: 8, gold: 4, crystal: 6, gem: 2, antimatter: 2 })) if (ITEMS[k]) give(k, n, true);
  renderWorlds(); renderGoal(); renderStatus(); renderHotbar(); writeSave();
  banner('Everything unlocked!', 'All nine worlds (with the three in Andromeda), the Galaxy drive, every suit, the best sword and armour, the Rover, 5,000 coins, 12 fuel cells, and minerals to try the final mission forge. Fly anywhere from the ship\'s star map, or pick a world on the title screen.');
}
function jumpWave(n) {
  if (TEST_BUILD) return;
  if (!state.won) unlockAll();
  profile.waves[look.planet.id] = Math.max(0, Math.min(LAST_WAVE - 1, n));
  saveProfile(); renderGoal();
  toast(`Next wave here is ${profile.waves[look.planet.id] + 1}. Start it at the Wave beacon by the ship.`);
}
function renderSettings() {
  const row = (label, html) => `<div class="setrow"><span>${label}</span>${html}</div>`;
  const pct = (k) => `<input type="range" min="0" max="100" value="${Math.round(settings[k] / (k === 'sound' ? 0.7 : 1) * 100)}" data-k="${k}">`;
  const dnote = hardcore() ? 'Hardcore is always Hard.' : DIFF[profile.diff].note;
  $('setBody').innerHTML = row('Difficulty', '<div>' + ['easy', 'normal', 'hard'].map(d => `<button class="${(hardcore() ? 'hard' : profile.diff) === d ? 'on' : ''}" data-d="${d}"${hardcore() ? ' disabled' : ''}>${DIFF[d].name}</button>`).join('') + '</div>')
    + `<p class="sub" style="margin:-4px 0 8px">${dnote}</p>`
    + row('Music', pct('music')) + row('Effects', pct('sound')) + row('World sounds', pct('world'))
    + row('Picture', '<div>' + ['low', 'normal', 'high'].map(q => `<button class="${settings.quality === q ? 'on' : ''}" data-q="${q}">${{ low: 'Fast', normal: 'Normal', high: 'Far view' }[q]}</button>`).join('') + '</div>')
    + row(TOUCH ? 'Look speed' : 'Mouse speed', `<input type="range" min="30" max="250" value="${Math.round(settings.mouse * 100)}" data-k="mouse">`)
    + row('Game feel', '<div>' + [['shake', 'Screen shake'], ['slow', 'Slow motion'], ['sparkle', 'Ore sparkle']].map(([k, n]) => `<button data-feel="${k}" class="${G.feel(k) ? 'on' : ''}">${n}</button>`).join('') + '</div>')
    + (TEST_BUILD ? '' : `<h3 class="testh">Try everything</h3><p class="sub">For testing: opens all nine worlds, fixes your ship, fits the Galaxy drive and gives every suit and the best gear.</p>`
    + row('Unlock', `<div><button data-t="all">${profile.testAll ? 'Unlocked ✔ (give again)' : 'Unlock everything'}</button></div>`)
    + row('Jump to wave', `<div>${[10, 20, 30, 40, 49].map(n => `<button data-w="${n}">${n === 49 ? 'Dragon (50)' : n + 1}</button>`).join('')}</div>`))
    + (TEST_BUILD ? `<h3 class="testh">Tell us what you think</h3>` + row('Feedback', '<div><button id="fbOpen2">Give feedback</button></div>') : '');
  $('setBody').querySelectorAll('input').forEach(i => i.oninput = () => { const k = i.dataset.k, v = +i.value / 100; settings[k] = k === 'sound' ? v * 0.7 : v; applySettings(); saveSettings(); });
  $('setBody').querySelectorAll('button[data-feel]').forEach(b => b.onclick = () => { settings.feel = settings.feel || {}; settings.feel[b.dataset.feel] = !G.feel(b.dataset.feel); saveSettings(); renderSettings(); });
  $('setBody').querySelectorAll('button[data-q]').forEach(b => b.onclick = () => { settings.quality = b.dataset.q; applySettings(); saveSettings(); renderSettings(); });
  const ub = $('setBody').querySelector('button[data-t]'); if (ub) ub.onclick = () => { unlockAll(); renderSettings(); };
  const fb2 = $('fbOpen2'); if (fb2) fb2.onclick = () => openFeedback();
  $('setBody').querySelectorAll('button[data-d]').forEach(b => b.onclick = () => { profile.diff = b.dataset.d; saveProfile(); renderSettings(); toast(`Difficulty: ${DIFF[profile.diff].name}`); });
  $('setBody').querySelectorAll('button[data-w]').forEach(b => b.onclick = () => { if (!playing) { toast('Land on a world first, then jump to a wave.'); return; } jumpWave(+b.dataset.w); closePanels(); });
}
$('setBtn').onclick = () => { closePanels(false); openPanel('setPanel'); };
$('setBtn2').onclick = () => openPanel('setPanel');
$('photoBtn').onclick = () => { closePanels(false); setTimeout(() => G.photo.toggle(true), 50); };
$('tPhoto').addEventListener('click', (e) => { e.preventDefault(); G.photo.toggle(true); });
applySettings();
$('campBtn').onclick = () => { closePanels(false); enterCampMode(); };
$('newBtn').onclick = () => {
  if ($('newBtn').dataset.armed) { landOn(picked, true); start(); return; }
  $('newBtn').dataset.armed = '1'; $('newBtn').textContent = 'Click again to wipe your world';
};
if (FILM) frame(); else requestAnimationFrame(frame);

// hooks for automated testing and screenshots
// for tests and films: write down every sound, then mix it into a recording
window.__sound = { record: soundRecord, time: soundTime, log: soundLog, render: renderSoundLog, sfx };
window.__game = {
  wilds, PLANETS, planetById, worldParams, G, mounts, merchant, raiders, rival, hatchery, ruins, events, season,
  signs, land, sling, robot, crates, extraTabs, frameHooks, renderBook, setBookTab: (t) => { bookWorld = t; }, shipyard, enterStation, leaveStation, get station() { return station; }, get shipMesh() { return shipMesh; }, renderShip, tankSize, social, juice, photo, badges, settings, BADGES, sfx, track: (e, n) => G.track(e, n), visitBase, leaveVisit, get visiting() { return visiting; },
  get world() { return world; }, get player() { return player; }, get state() { return state; },
  THREE, scene, camera, renderer, give, make: (out) => make(RECIPES.find(r => r.out === out)), install, launch, landAgain, openPanel, closePanels: () => closePanels(false),
  start: () => { playing = true; $('hud').classList.remove('hide'); $('touch').classList.add('on'); for (const p of panels) $(p).classList.add('hide'); renderHotbar(); renderGoal(); },
  pending: () => updateChunks(50), landOn, get look() { return look; },
  hit: () => hit, mouse, keys, tch, TOUCH, dig, useAction, renderGoal, get launchT() { return launchT; },
  adv, race, friends, get chat() { return chat; }, enterCampMode, leaveCampMode, get inCamp() { return inCamp; }, rigs: rigsMod, get profile() { return profile; }, travel, flyTo, openSupply, get aim() { return aim; }, renderStatus, get quests() { return quests; }, get pets() { return pets; }, get team() { return team; }, frame, stepNow, findNear, canMake, RECIPES, ITEMS, PARTS, nearShip, SHIP_CENTER, SHIP_BASE, get playing() { return playing; }, get hooks() { return hooks; }, enterTeamMode, leaveTeamMode, myJobs, makeRover, unlockAll, jumpWave, toggleView, get behind() { return behind; }, get treasures() { return treasures; }, sparkle, get digPh() { return digPh; }, renderForge, renderMap, finalSteps,
  farm, get mode() { return mode; }, setMode: (m) => { mode = m; waveMode.s = m === 'hc' ? '_hc' : ''; renderWorlds(); }, realStart: () => start(), mach, vill, herd, drink, get hitNow() { return hit; }, get water() { return water; }, gameOver, renderBag, renderSettings, get gameIsOver() { return gameIsOver; }, B, BLOCKS,
};

// ---- public test build: anonymous progress counts and a feedback form
function openFeedback() {
  openPanel('fbPanel'); let stars = 0;
  const draw = () => $('fbStars').querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i < stars));
  $('fbStars').querySelectorAll('button').forEach((b, i) => b.onclick = () => { stars = i + 1; draw(); $('fbSend').disabled = false; });
  $('fbText').value = ''; $('fbSend').disabled = true; draw();
  $('fbSend').onclick = () => {
    const words = (chat ? chat.clean($('fbText').value) : $('fbText').value).replace(/\s+/g, ' ').trim().slice(0, 280);
    tmSend(`feedback/stars-${stars}`, words || `${stars} stars, no comment`);
    profile.fbSent = 1; saveProfile(); closePanels(); toast('Thank you! Your feedback was sent.');
  };
}
$('fbClose').onclick = () => closePanels();
$('fbBtn').onclick = () => openFeedback();
if (TEST_BUILD) {
  $('fbBtn').classList.remove('hide');
  tmVisit('V40');
  let asked = false, playedS = 0;
  setInterval(() => {
    if (!playing || !state || inCamp || race.active || profile.testAll) return;
    playedS += 10;
    const id = look.planet.id;
    tmOnce('progress/1-started', 'Started playing');
    const parts = PARTS.filter(p => state.fixed[p.id]).length;
    for (let n = 1; n <= parts; n++) tmOnce(`progress/2-ship-part-${n}`, `Fixed ${n} of 4 ship parts`);
    if (state.won) tmOnce('progress/3-ship-fixed', 'Ship fixed');
    for (const w of [1, 5, 10, 20, 30, 40, 50]) if (wavesOn(id) >= w) tmOnce(`progress/4-wave-${w}`, `Cleared wave ${w} on any world`);
    tmOnce(`world/${id}`, `Landed on ${look.planet.name}`);
    if (Object.keys(profile.visited).length > 1) tmOnce('progress/5-left-first-world', 'Flew to a second world');
    if (profile.final) tmOnce('progress/6-final-mission-started', 'Forged a final mission part');
    if (profile.galaxyDone) tmOnce('progress/7-reached-andromeda', 'Reached Andromeda');
    if (!asked && !profile.fbSent && playedS >= 15 * 60) { asked = true; toast('Enjoying the test? Press Esc and tap "Give feedback". It takes 10 seconds.'); }
  }, 10000);
}
