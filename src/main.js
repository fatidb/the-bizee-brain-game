// Bizzee Brain — Puzzle 01: The Clockmaker's Chest
// A laser-cut plywood puzzle box built in code (engravings and wood made with Higgsfield), and a brass key model.
// Controls: 2 fingers rotate/pinch, 1 finger slides a part on its groove, tap = binary action,
// drag a loose object off the screen to store it in the bag.
import * as THREE from '../vendor/three/three.module.min.js';
import { RoomEnvironment } from '../vendor/three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { t, setLang, applyStatic, hintsText } from './i18n.js';
import { computeBoundsTree, acceleratedRaycast } from '../vendor/three-mesh-bvh/index.module.js';

// The chest models are dense: index their triangles once so every ray (placing parts, every touch) is instant.
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const $ = (s) => document.querySelector(s);
const V3 = THREE.Vector3;

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.82;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('#stage').appendChild(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 100);
let zoom = 1;
const LOOK = new V3(0, 0.05, 0);
function fitCamera() {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const need = 4.3;
  const base = Math.max(need / (2 * t), need / (2 * t * camera.aspect));
  const d = base * zoom;
  camera.position.set(0, d * 0.34 + LOOK.y, d);
  camera.lookAt(LOOK);
}
fitCamera();

// lights matched to the backdrop: warm brass lamp upper-left, cool shelf rim, soft fill
scene.add(new THREE.HemisphereLight(0xd8e6ff, 0x1a120c, 0.32));
const lamp = new THREE.SpotLight(0xffd29a, 250, 40, 0.5, 0.65, 1.7);
lamp.position.set(-4.5, 7.5, 4);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
lamp.shadow.bias = -0.0004;
lamp.shadow.normalBias = 0.03;
scene.add(lamp, lamp.target);
const rim = new THREE.DirectionalLight(0x8fb0ff, 1.1);
rim.position.set(5, 3.5, -6);
scene.add(rim);
const fill = new THREE.DirectionalLight(0xffe0c0, 0.7);
fill.position.set(3, 1.2, 7);
scene.add(fill);

// shadow catcher on the felt
const catcher = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.55 }));
catcher.rotation.x = -Math.PI / 2; catcher.position.y = -1.55; catcher.receiveShadow = true;
scene.add(catcher);

// dust motes floating in the lamp light
const dust = (() => {
  const n = 160, pos = new Float32Array(n * 3), spd = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 9; pos[i * 3 + 1] = Math.random() * 6 - 1.5; pos[i * 3 + 2] = (Math.random() - 0.5) * 6; spd[i] = 0.03 + Math.random() * 0.08; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff3d6'); gr.addColorStop(1, 'rgba(255,220,160,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const m = new THREE.PointsMaterial({ size: 0.05, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(g, m); scene.add(p); p.userData.spd = spd; return p;
})();

// ---------- materials ----------
// laser-cut birch plywood: pale faces with burnt line engravings, dark burnt cut edges
const manager = new THREE.LoadingManager();
const texLoader = new THREE.TextureLoader(manager);
function woodMap(url, rep = 1) {
  const t = texLoader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; return t;
}
const birchMap = woodMap('assets/wood/birch.jpg', 1);
const wood = (opts) => new THREE.MeshStandardMaterial({ map: birchMap, roughness: 0.72, metalness: 0, ...opts });
const faceMat = (name) => new THREE.MeshStandardMaterial({ map: woodMap('assets/wood/' + name + '.jpg'), roughness: 0.72 });
const M = {
  birch: wood(),
  amber: wood({ color: 0xe0a868 }), // a warmer stained ply for moving parts
  teal: wood({ color: 0x3f8a92 }), // a stained accent, like a dyed veneer
  edge: wood({ color: 0x6e4122, roughness: 0.9 }), // laser-burnt cut edges
  burn: new THREE.MeshStandardMaterial({ color: 0x3b2110, roughness: 0.95 }),
  front: faceMat('front'), back: faceMat('back'), side: faceMat('side'), top: faceMat('top'),
  brass: new THREE.MeshStandardMaterial({ color: 0xd2a451, metalness: 1, roughness: 0.3 }),
  brassDark: new THREE.MeshStandardMaterial({ color: 0x7a5a24, metalness: 1, roughness: 0.45 }),
  hole: new THREE.MeshStandardMaterial({ color: 0x120a05, roughness: 1 }),
  velvet: new THREE.MeshStandardMaterial({ color: 0x0f3d44, roughness: 1 }),
};
const proxyMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function mk(geo, mat, x, y, z, parent) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
// a plywood board: burnt edges, a face material on the side that points out
function board(w, h, d, out, face, x, y, z, parent) {
  const mats = [M.edge, M.edge, M.edge, M.edge, M.edge, M.edge];
  const idx = { '+x': 0, '-x': 1, '+y': 2, '-y': 3, '+z': 4, '-z': 5 };
  const thin = w < h && w < d ? 'x' : h < d ? 'y' : 'z';
  mats[idx['+' + thin]] = mats[idx['-' + thin]] = M.birch;
  if (out) mats[idx[out]] = face || M.birch;
  return mk(B(w, h, d), mats, x, y, z, parent);
}
function hitProxy(w, h, d, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(B(w, h, d), proxyMat); m.position.set(x, y, z); return m; }
// normalise a GLB: centre it and scale so that its size along `axis` equals `len`
function normalise(root, axis, len) {
  const bb = new THREE.Box3().setFromObject(root); const size = bb.getSize(new V3()); const c = bb.getCenter(new V3());
  const s = len / size[axis]; const g = new THREE.Group(); root.position.sub(c); g.add(root); g.scale.setScalar(s);
  return g;
}

// ---------- tiny tween system ----------
const tweens = [];
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t) => { const c = 1.3; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function animate(obj, prop, to, dur, done, ease = easeOut) {
  const tw = { obj, prop, from: obj[prop], to, dur, t: 0, done, ease }; tweens.push(tw); return tw;
}

// ---------- audio (synthesised) ----------
let ac = null;
const actx = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());
function noise(dur, freq, q, gain, type = 'bandpass') {
  const a = actx(); const n = a.createBuffer(1, Math.max(1, (a.sampleRate * dur) | 0), a.sampleRate);
  const d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const s = a.createBufferSource(); s.buffer = n;
  const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = a.createGain(); g.gain.value = gain; s.connect(f).connect(g).connect(a.destination); s.start();
}
function tone(freq, dur, gain, type = 'sine') {
  const a = actx(); const o = a.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = a.createGain(); g.gain.setValueAtTime(gain, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
const sfx = {
  wood: () => noise(0.07, 900, 1.4, 0.7),
  tick: () => noise(0.02, 1600, 5, 0.25),
  clack: () => { noise(0.12, 520, 2, 1.1); noise(0.04, 2600, 3, 0.35); },
  thunk: () => noise(0.16, 160, 1, 1.6, 'lowpass'),
  metal: () => { tone(2300, 0.16, 0.08, 'triangle'); tone(3550, 0.1, 0.04); noise(0.03, 5200, 2, 0.4); },
  rattle: () => { for (let i = 0; i < 3; i++) setTimeout(() => { noise(0.03, 3000, 3, 0.4); tone(1900 + i * 140, 0.06, 0.03, 'triangle'); }, i * 55); },
  pickup: () => { tone(880, 0.12, 0.05, 'triangle'); noise(0.03, 4000, 2, 0.2); },
  bag: () => { noise(0.1, 700, 1, 0.5); tone(660, 0.18, 0.05); },
  gears: () => { for (let i = 0; i < 9; i++) setTimeout(() => noise(0.025, 2200 + Math.random() * 800, 6, 0.3), i * 70); },
  chime: () => [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 1.4, 0.09), i * 120)),
};

// ---------- UI helpers ----------
let toastT;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400);
}
const ICONS = {
  key: '<img src="assets/key_icon.png" alt="">',
  gear: '<svg viewBox="0 0 64 64" width="44" height="44"><g fill="#e0a868" stroke="#6e4122" stroke-width="2"><path d="M32 6l5 7 8-3 2 8 8 2-3 8 7 5-7 5 3 8-8 2-2 8-8-3-5 7-5-7-8 3-2-8-8-2 3-8-7-5 7-5-3-8 8-2 2-8 8 3z"/><circle cx="32" cy="32" r="7" fill="#2b1a0e"/></g></svg>',
};
const bag = [];
function renderBag() {
  document.querySelectorAll('.slot').forEach((s, i) => { s.innerHTML = bag[i] ? ICONS[bag[i]] : ''; s.classList.toggle('full', !!bag[i]); });
}

// ---------- difficulty ----------
// every game draws its layout and codes from one seed: ?seed=123 in the address replays the same chest
const SEED = (() => { const q = +new URLSearchParams(location.search).get('seed'); return Number.isFinite(q) && q > 0 ? q >>> 0 : (Math.random() * 2 ** 32) >>> 0; })();
const rnd = ((a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(SEED); // mulberry32
const coin = () => (rnd() < 0.5 ? 1 : -1);
const r4 = () => 2 + Math.floor(rnd() * 3); // 2..4 (the dials start on 1)
// tier 0: strip, dial, two panels, a gear train, a drawer, the key.
// tier 1 adds the hidden code plate and three levers that hold the gears.
// tier 2 adds three dials, a second missing gear, a covered lever bank, the lid medallion and the true lock behind.
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// every game is laid out differently: the gear compartment and the gear train swap sides, the drawer moves,
// the strip and its dials sit left or right, every cover and shutter slides one way or the other, the stars are mirrored
const LAYOUT = { sx: coin(), dx: coin(), fx: coin(), cz: coin(), bx: coin(), hx: coin(), st: coin() };
const pattern = () => { let p; do p = [0, 1, 2].map(() => (rnd() < 0.5 ? 1 : 0)); while (p.every((u) => u === p[0])); return p; }; // never all the same way
const DIFFS = {
  apprentice: { tier: 0, dials: 1, code: [r4()], latch: true, levers: null, stars: null, realLockBehind: false, hints: Infinity, video: 'assets/video/win.mp4' },
  craftsman: { tier: 1, dials: 1, code: [r4()], latch: false, levers: null, stars: shuffle([0, 1, 2, 3]), realLockBehind: false, hints: 5, video: 'assets/video/win.mp4' },
  master: { tier: 2, dials: 3, code: [r4(), r4(), r4()], latch: false, levers: pattern(), stars: null, realLockBehind: true, hints: 0, video: 'assets/video/win_master.mp4' },
};
// the order a player meets the mechanisms in: drives the hints and the step counter
const STEPS = {
  apprentice: ['strip', 'dial', 'panelR', 'gearA', 'latch', 'panelL', 'peg1', 'crank', 'drawer', 'key', 'insert', 'turn'],
  craftsman: ['cover', 'strip', 'dial', 'panelR', 'gearA', 'flip', 'panelL', 'peg1', 'crank', 'star0', 'star1', 'star2', 'star3', 'drawer', 'key', 'insert', 'turn'],
  master: ['strip', 'cover', 'dial0', 'dial1', 'dial2', 'panelR', 'gearA', 'flip', 'panelL', 'peg1', 'crankA', 'backCover', 'lever0', 'lever1', 'lever2', 'drawer', 'gearB', 'peg2', 'crankB', 'rings', 'key', 'shutter', 'insert', 'turn'],
};
// texts follow the chosen language
for (const [k, d] of Object.entries(DIFFS)) {
  Object.defineProperties(d, {
    label: { get: () => t('mode.' + k) },
    plateTitle: { get: () => t('plate.' + k + '.title') },
    plateNote: { get: () => t('plate.' + k + '.note') },
  });
}
let DIFF = DIFFS.apprentice, MODE = 'apprentice';
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('bb.' + k)); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem('bb.' + k, JSON.stringify(v)); } catch (_) { /* private mode */ } },
};

// ---------- world state ----------
const box = new THREE.Group(); scene.add(box);
const parts = [];
function part(obj, def) { const p = { obj, ...def }; obj.traverse((o) => (o.userData.part = p)); parts.push(p); return p; }
function setSlide(p, v) { p.value = v; p.obj.position.copy(p.base).addScaledVector(p.axis, v); }
function wiggle(p) { const v = p.value; setSlide(p, Math.min(p.max, v + 0.03)); setTimeout(() => setSlide(p, v), 90); sfx.wood(); }

let strip, panel, key, keyhole, lidPivot, gem, gemLight, glow;
const dials = [];
let dialOn = false, keyInserted = false, keyTurned = false, opened = false;
const solved = {};
// named mechanisms and what has happened to them
const P = {};
const F = { got: new Set(), latch: false, pinOut: false, starProg: 0, starsOk: false, peg1: false, peg2: false, trainA: false, trainB: false, leversOk: false, medalFree: false, medalOpen: false };
const levers = [];
let medalPos = 0;

// a brass gear, flat in its XY plane
const gearGeos = {};
function gearGeo(r, n = 12, th = 0.03) {
  const k = r + '_' + n + '_' + th; if (gearGeos[k]) return gearGeos[k];
  const sh = new THREE.Shape(), ri = r * 0.8, w = (Math.PI * 2) / n;
  for (let i = 0; i < n; i++) {
    const a = i * w;
    [[ri, a], [r, a + w * 0.18], [r, a + w * 0.45], [ri, a + w * 0.63]].forEach(([rr, aa], j) => {
      const x = Math.cos(aa) * rr, y = Math.sin(aa) * rr; if (!i && !j) sh.moveTo(x, y); else sh.lineTo(x, y);
    });
  }
  sh.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.2, 0, Math.PI * 2, true); sh.holes.push(hole);
  for (let i = 0; i < 4; i++) { const h = new THREE.Path(), a = i * Math.PI / 2 + Math.PI / 4; h.absarc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.15, 0, Math.PI * 2, true); sh.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -th / 2); g.computeVertexNormals();
  return (gearGeos[k] = g);
}
const GEAR_R = 0.094;
function gearMesh(parent, x = 0, y = 0, z = 0) { return mk(gearGeo(GEAR_R), M.brass, x, y, z, parent); }
function slidePart(obj, axis, max, extra = {}) { return part(obj, { type: 'slide', axis, base: obj.position.clone(), min: 0, max, value: 0, ...extra }); }
// something the player can carry off the chest into the bag
function pickPart(obj, item, available, foundMsg, extra = {}) {
  return part(obj, { type: 'pick', item, available, home: { parent: obj.parent, p: obj.position.clone(), q: obj.quaternion.clone(), s: obj.scale.clone() },
    onTap() { if (available()) toast(t(foundMsg)); }, ...extra });
}

// ---------- build the chest (laser-cut plywood, every part made here) ----------
const W = 3, D = 2.7, HB = 1.6, HL = 0.42, T = 0.06;
const yMin = -HB / 2, yMax = HB / 2, zMax = D / 2, zMin = -D / 2, xMax = W / 2;
const KL = 0.62; // key length
let trainGears = [], turning = false, rings = [], ringG = null, ringKey = null;

// burnt symbols for the dials and the code plate: 1 moon, 2 star, 3 sun, 4 mountain
function drawSymbol(x, n, cx, cy, r) {
  x.beginPath();
  if (n === 1) { x.arc(cx, cy, r, 0.3 * Math.PI, 1.7 * Math.PI); x.arc(cx + r * 0.5, cy, r * 0.82, 1.62 * Math.PI, 0.38 * Math.PI, true); x.fill(); return; }
  if (n === 2) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); return; }
  if (n === 3) {
    x.arc(cx, cy, r * 0.45, 0, Math.PI * 2); x.fill(); x.lineWidth = r * 0.16; x.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 0.65, cy + Math.sin(a) * r * 0.65); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.stroke(); }
    return;
  }
  x.moveTo(cx, cy - r); x.lineTo(cx + r * 0.95, cy + r * 0.75); x.lineTo(cx - r * 0.95, cy + r * 0.75); x.closePath(); x.fill();
}
function canvasMat(w, h, paint, opts = {}, flip = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  if (flip) { x.translate(w, 0); x.scale(-1, 1); } // drawn mirrored so it reads right on a mirrored side
  paint(x, w, h);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.75, ...opts });
}
const BIRCH_BG = '#ecd3a6', BURN = '#4a2812';
// finger joints at the vertical corners: every other step shows the neighbouring board's end
function fingers(parent, h, y0, n) {
  const sh = h / n;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 1; i < n; i += 2) {
    const yc = y0 - h / 2 + (i + 0.5) * sh;
    const a = mk(new THREE.PlaneGeometry(T, sh), M.edge, sx * (W / 2 - T / 2), yc, sz * (D / 2 + 0.0015), parent);
    a.rotation.y = sz < 0 ? Math.PI : 0; a.castShadow = false;
    const b = mk(new THREE.PlaneGeometry(T, sh), M.birch, sx * (W / 2 + 0.0015), yc, sz * (D / 2 - T / 2), parent);
    b.rotation.y = sx * Math.PI / 2; b.castShadow = false;
  }
}
// an open ring with a gap: the rings of the lid maze
function cRing(r0, r1, gap) {
  const s = new THREE.Shape(); s.absarc(0, 0, r1, gap / 2, Math.PI * 2 - gap / 2, false); s.absarc(0, 0, r0, Math.PI * 2 - gap / 2, gap / 2, true); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.028, bevelEnabled: false, curveSegments: 28 }); g.rotateX(-Math.PI / 2); return g;
}

function build({ keyGltf }) {
  box.quaternion.identity();
  const tier = DIFF.tier;
  catcher.position.y = yMin - 0.62;

  // ----- the box: four engraved walls, a floor, little feet -----
  const baseG = new THREE.Group(); box.add(baseG);
  board(W, HB, T, '+z', M.front, 0, 0, zMax - T / 2, baseG);
  board(W, HB, T, '-z', M.back, 0, 0, zMin + T / 2, baseG);
  board(T, HB, D - 2 * T, '+x', M.side, xMax - T / 2, 0, 0, baseG);
  board(T, HB, D - 2 * T, '-x', M.side, -xMax + T / 2, 0, 0, baseG);
  board(W - 2 * T, T, D - 2 * T, '-y', M.birch, 0, yMin + T / 2, 0, baseG);
  const floor = mk(new THREE.PlaneGeometry(W - 2 * T, D - 2 * T), M.velvet, 0, yMin + T + 0.002, 0, baseG); floor.rotation.x = -Math.PI / 2;
  fingers(baseG, HB, 0, 7);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) board(0.22, 0.06, 0.22, '+y', M.amber, sx * (xMax - 0.17), yMin - 0.03, sz * (zMax - 0.17), baseG);
  const floorY = yMin + T;

  const keyMesh = (len = KL) => normalise(keyGltf.scene.clone(true), 'x', len);
  const makeKey = (len = KL) => { const g = new THREE.Group(); g.add(keyMesh(len)); g.add(hitProxy(len * 1.05, len * 0.42, 0.18)); return g; };
  const makeGear = () => { const g = new THREE.Group(); gearMesh(g); g.add(hitProxy(0.26, 0.26, 0.08)); return g; };

  // ----- FRONT: a sliding strip over the dials, the lock, a drawer -----
  const z0 = zMax;
  const sy = -0.12, sw = 1.1, sh = 0.2, sx0 = -0.62 * LAYOUT.fx;
  for (const s of [-1, 1]) mk(B(2.7, 0.035, 0.05), M.amber, 0, sy + s * (sh / 2 + 0.02), z0 + 0.025, box);
  const groove = mk(new THREE.PlaneGeometry(2.66, sh + 0.006), M.burn, 0, sy, z0 + 0.001, box); groove.castShadow = false;
  const stripObj = mk(B(sw, sh, 0.035), M.teal, sx0, sy, z0 + 0.034, box);
  for (const s of [-1, 1]) mk(B(0.018, sh * 0.62, 0.004), M.burn, s * (sw / 2 - 0.1), 0, 0.018, stripObj).castShadow = false;
  strip = slidePart(stripObj, new V3(LAYOUT.fx, 0, 0), 1.25, { openMsg: 'dial.found', onTap() { wiggle(this); toast(t('strip.loose')); } });

  const dialFace = canvasMat(256, 256, (x) => {
    x.fillStyle = BIRCH_BG; x.fillRect(0, 0, 256, 256); x.fillStyle = BURN; x.strokeStyle = BURN;
    drawSymbol(x, 1, 128, 34, 22); drawSymbol(x, 2, 222, 128, 24); drawSymbol(x, 3, 128, 222, 24); drawSymbol(x, 4, 34, 128, 22);
    x.lineWidth = 5; x.strokeRect(6, 6, 244, 244);
  });
  // the dials sit under the strip, numbered left to right whichever end the strip covers
  const dialX = LAYOUT.fx > 0 ? sx0 - sw / 2 + 0.2 : sx0 + sw / 2 - 0.2 - (DIFF.dials - 1) * 0.25;
  for (let i = 0; i < DIFF.dials; i++) {
    const dial = new THREE.Group(); dial.position.set(dialX + i * 0.25, sy, z0 + 0.003); box.add(dial);
    mk(B(0.2, 0.2, 0.004), [M.edge, M.edge, M.edge, M.edge, dialFace, M.edge], 0, 0, 0, dial);
    const knob = new THREE.Group(); knob.position.z = 0.006; dial.add(knob);
    const disc = mk(new THREE.CylinderGeometry(0.058, 0.058, 0.008, 32), M.amber, 0, 0, 0, knob); disc.rotation.x = Math.PI / 2;
    mk(B(0.014, 0.05, 0.003), M.burn, 0, 0.028, 0.005, knob);
    dial.add(hitProxy(0.24, 0.24, 0.02, 0, 0, 0.005));
    const d = { pos: 1, knob, obj: dial };
    dials.push(d);
    part(dial, {
      type: 'tap',
      onTap() {
        if (strip.value < 0.5) return;
        d.pos = (d.pos % 4) + 1;
        animate(knob.rotation, 'z', -(d.pos - 1) * Math.PI / 2, 0.18);
        sfx.tick(); sfx.wood();
        const was = dialOn;
        dialOn = dials.every((q, j) => q.pos === DIFF.code[j]);
        if (dialOn) F.got.add('dialSet');
        if (dialOn && !was) setTimeout(() => { sfx.gears(); toast(t('gears')); }, 250);
        else if (!dialOn && was) setTimeout(() => sfx.thunk(), 200);
      },
    });
  }

  if (DIFF.tier === 0) {
    // Apprentice: the symbol to set is burnt into the groove beside the dial, hidden by the strip too
    const tag = mk(new THREE.PlaneGeometry(0.16, 0.16), canvasMat(128, 128, (x) => {
      x.fillStyle = BIRCH_BG; x.fillRect(0, 0, 128, 128); x.fillStyle = BURN; x.strokeStyle = BURN; x.lineWidth = 5; x.strokeRect(5, 5, 118, 118);
      drawSymbol(x, DIFF.code[0], 64, 64, 36);
    }), dialX + 0.27 * LAYOUT.fx, sy, z0 + 0.002, box);
    tag.castShadow = false;
  }

  // the drawer, low on the front, opened by the gear train (or by the levers in Master)
  const dy = -0.52, dx = 0.55 * LAYOUT.dx, dw = 0.9, dh = 0.2;
  mk(new THREE.PlaneGeometry(dw + 0.02, dh + 0.02), M.hole, dx, dy, z0 + 0.001, box).castShadow = false;
  const drawerObj = new THREE.Group(); drawerObj.position.set(dx, dy, z0 + 0.02); box.add(drawerObj);
  mk(B(dw, dh, 0.04), M.amber, 0, 0, 0, drawerObj);
  const dk = mk(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 20), M.teal, 0, 0, 0.035, drawerObj); dk.rotation.x = Math.PI / 2;
  mk(B(dw - 0.08, 0.015, 0.46), M.birch, 0, -dh / 2 + 0.02, -0.25, drawerObj);
  for (const s of [-1, 1]) mk(B(0.015, dh - 0.05, 0.46), M.birch, s * (dw / 2 - 0.05), -0.02, -0.25, drawerObj);
  mk(B(dw - 0.08, dh - 0.05, 0.015), M.birch, 0, -0.02, -0.47, drawerObj);
  P.drawer = slidePart(drawerObj, new V3(0, 0, 1), 0.4, { // the tray never leaves the opening
    openMsg: 'drawer.open', lock: () => (tier === 2 ? !F.leversOk : tier === 1 ? !F.starsOk : !F.trainA), lockMax: 0.015,
    onTap() { wiggle(this); toast(t(this.lock() ? 'drawer.stuck' : 'drawer.moves')); },
  });
  const inDrawer = tier === 2 ? makeGear() : makeKey();
  inDrawer.position.set(0, -dh / 2 + 0.04, -0.2); inDrawer.rotation.x = -Math.PI / 2; if (tier < 2) inDrawer.scale.set(1, 1, 0.55);
  drawerObj.add(inDrawer);
  if (tier === 2) P.gearB = pickPart(inDrawer, 'gear', () => P.drawer.value > 0.3, 'gear.found', { id: 'gearB' });
  else P.key = key = pickPart(inDrawer, 'key', () => P.drawer.value > 0.3, 'key.found', { id: 'key' });

  // ----- SIDES: one side holds a compartment (a gear, a code card), the other the gear train.
  // Which side is which changes every game: the whole group is mirrored.
  const sideG = new THREE.Group(); sideG.scale.x = LAYOUT.sx; box.add(sideG);
  const py = 0.02, ph = 0.72, pd = 1.15, pz0 = zMax - 0.22 - pd / 2, cz = pz0 + 0.12, off = 0.06;
  for (const sx of [-1, 1]) {
    for (const s of [-1, 1]) mk(B(off + 0.05, 0.05, 2.3), M.amber, sx * (xMax + (off + 0.05) / 2), py + s * (ph / 2 + 0.015), 0, sideG); // grooved rails hold the panel's edges
    const felt = mk(new THREE.PlaneGeometry(0.82, ph * 0.72), M.velvet, sx * (xMax + 0.002), py, cz, sideG); felt.rotation.y = sx * Math.PI / 2; felt.castShadow = false;
  }
  const panelObj = mk(B(0.04, ph, pd), M.amber, xMax + off + 0.02, py, pz0, sideG);
  mk(B(0.006, ph * 0.5, 0.03), M.burn, 0.021, 0, -pd / 2 + 0.1, panelObj).castShadow = false;
  panel = slidePart(panelObj, new V3(0, 0, -1), 1.05, {
    openMsg: 'compartment', lock: () => !dialOn, lockMax: 0.03,
    onTap() { wiggle(this); toast(dialOn ? t('panel.moves') : t('panel.stuck')); },
  });
  const gA = makeGear(); gA.position.set(xMax + 0.022, py + 0.04, cz + 0.17); gA.rotation.y = Math.PI / 2; sideG.add(gA);
  P.gearA = pickPart(gA, 'gear', () => panel.value > 0.6, 'gear.found', { id: 'gearA' });
  if (DIFF.levers) {
    const plq = mk(new THREE.PlaneGeometry(0.38, 0.2), canvasMat(256, 136, (x) => {
      x.fillStyle = BIRCH_BG; x.fillRect(0, 0, 256, 136); x.strokeStyle = BURN; x.fillStyle = BURN; x.lineWidth = 6; x.strokeRect(5, 5, 246, 126);
      DIFF.levers.forEach((u, i) => { const cx = 50 + i * 78; x.beginPath(); if (u) { x.moveTo(cx, 28); x.lineTo(cx + 26, 78); x.lineTo(cx - 26, 78); } else { x.moveTo(cx, 108); x.lineTo(cx + 26, 58); x.lineTo(cx - 26, 58); } x.closePath(); x.fill(); });
    }, {}, LAYOUT.sx < 0), xMax + 0.004, py + 0.02, cz - 0.2, sideG);
    plq.rotation.y = Math.PI / 2; plq.castShadow = false;
  }
  if (DIFF.stars) {
    // a card showing the back of the chest (as seen from behind) with the stars numbered in press order
    const card = mk(new THREE.PlaneGeometry(0.4, 0.24), canvasMat(300, 180, (x) => {
      x.fillStyle = BIRCH_BG; x.fillRect(0, 0, 300, 180); x.strokeStyle = BURN; x.fillStyle = BURN; x.lineWidth = 5; x.strokeRect(8, 8, 284, 164);
      STARS.forEach(([sx, sy], i) => {
        const u = 8 + (1.5 - sx) / 3 * 284, v = 8 + (0.8 - sy) / 1.6 * 164;
        drawSymbol(x, 2, u, v, 17); x.font = 'bold 24px Georgia, serif'; x.textAlign = 'center'; x.fillText(String(DIFF.stars.indexOf(i) + 1), u + 26, v + 24);
      });
    }, {}, LAYOUT.sx < 0), xMax + 0.004, py + 0.02, cz - 0.17, sideG);
    card.rotation.y = Math.PI / 2; card.castShadow = false;
  }

  // ----- LEFT: a latched panel hides the gear train and its crank -----
  const panelLObj = mk(B(0.04, ph, pd), M.amber, -(xMax + off + 0.02), py, pz0, sideG);
  P.panelL = slidePart(panelLObj, new V3(0, 0, -1), 1.05, {
    openMsg: tier === 2 ? 'train.found2' : 'train.found', lock: () => (DIFF.latch ? !F.latch : !F.pinOut), lockMax: 0.02,
    onTap() { wiggle(this); toast(t(!this.lock() ? 'panel.moves' : DIFF.latch ? 'panelL.stuck' : 'panelL.pinned')); },
  });
  if (!DIFF.latch) {
    // a brass pin drops through the top rail into the panel; only turning the chest over lets it fall back out
    pinObj = mk(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 14), M.brass, -(xMax + off + 0.02), py + ph / 2 + 0.02, pz0 + pd / 2 - 0.12, sideG);
    mk(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 18), M.brass, 0, 0.06, 0, pinObj);
    mk(new THREE.SphereGeometry(0.03, 14, 10), M.brass, 0, 0.075, 0, pinObj);
  }
  const latch = new THREE.Group(); latch.position.set(-0.03, ph / 2 - 0.12, -pd / 2 + 0.07); panelLObj.add(latch);
  const lp = mk(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 20), M.brass, 0, 0, 0, latch); lp.rotation.z = Math.PI / 2;
  mk(B(0.014, 0.04, 0.17), M.teal, -0.012, 0, -0.05, latch);
  latch.add(hitProxy(0.08, 0.16, 0.24, 0, 0, -0.04));
  if (DIFF.latch) mk(B(0.04, 0.06, 0.06), M.edge, -(xMax + 0.02), py + ph / 2 - 0.12, pz0 - pd / 2 - 0.05, sideG); // the keeper the latch hooks behind
  if (!DIFF.latch) latch.visible = false;
  P.latch = part(latch, {
    type: 'tap',
    onTap() {
      if (P.panelL.value > 0.05) return;
      F.latch = !F.latch; sfx.tick(); sfx.wood();
      animate(latch.rotation, 'x', F.latch ? Math.PI / 2 : 0, 0.2);
      if (F.latch) toast(t('latch.open'));
    },
  });
  const trainG = new THREE.Group(); trainG.position.set(-xMax - 0.004, py, cz); trainG.rotation.y = -Math.PI / 2; sideG.add(trainG);
  const GX = [0.27, 0.09, -0.09, -0.27], phase = (k) => (k % 2 ? Math.PI / 12 : 0);
  trainGears = [null, null, null, null];
  // the crank gear, with its handle
  const g0 = new THREE.Group(); g0.position.set(GX[0], 0, 0.02); trainG.add(g0); gearMesh(g0);
  mk(B(0.024, 0.12, 0.014), M.teal, 0, 0.06, 0.026, g0);
  const ck = mk(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 16), M.brass, 0, 0.11, 0.05, g0); ck.rotation.x = Math.PI / 2;
  g0.add(hitProxy(0.26, 0.3, 0.12, 0, 0.02, 0.03));
  trainGears[0] = g0;
  const g3 = new THREE.Group(); g3.position.set(GX[3], 0, 0.02); g3.rotation.z = phase(3); trainG.add(g3); gearMesh(g3);
  mk(B(0.02, 0.16, 0.01), M.burn, 0, 0, 0.02, g3);
  trainGears[3] = g3;
  const pegs = [1, 2].map((k) => {
    const pg = new THREE.Group(); pg.position.set(GX[k], 0, 0); trainG.add(pg);
    const pin = mk(new THREE.CylinderGeometry(0.013, 0.013, 0.05, 12), M.brass, 0, 0, 0.025, pg); pin.rotation.x = Math.PI / 2;
    pg.add(hitProxy(0.2, 0.2, 0.08, 0, 0, 0.03));
    const p = part(pg, {
      type: 'tap', drop: 'gear',
      onTap() { if (this.drop) toast(t('peg.empty')); },
      onDrop() {
        const g = new THREE.Group(); g.position.set(GX[k], 0, 0.02); g.rotation.z = phase(k); trainG.add(g); gearMesh(g);
        g.traverse((o) => (o.userData.part = p)); trainGears[k] = g;
        this.drop = null; F['peg' + k] = true; sfx.metal(); sfx.wood(); toast(t('peg.fit'));
        return true;
      },
    });
    return p;
  });
  P.peg1 = pegs[0]; P.peg2 = pegs[1];
  if (tier < 2) pegs[1].onDrop(); // only one gear is missing below Master
  const jam = (msg) => { sfx.thunk(); animate(g0.rotation, 'z', -0.35, 0.12, () => animate(g0.rotation, 'z', 0, 0.2)); toast(t(msg)); };
  const turnTrain = (full, done) => {
    turning = true; sfx.gears(); setTimeout(() => sfx.gears(), 700);
    const st = { a: 0 }; const tw = animate(st, 'a', Math.PI * 2, 1.5, () => { turning = false; done(); }, easeInOut);
    tw.onStep = () => trainGears.forEach((g, k) => { if (g && (full || k < 2)) g.rotation.z = phase(k) + (k % 2 ? 1 : -1) * st.a; });
  };
  P.crank = part(g0, {
    type: 'tap',
    onTap() {
      if (turning) return;
      if (!F.peg1) return jam('crank.jam');
      const full = F.peg2;
      turnTrain(full, () => {
        sfx.clack();
        if (tier < 2 || !full) { if (!F.trainA) { F.trainA = true; toast(t(tier === 0 ? 'crank.front' : 'crank.back')); if (DIFF.stars) popStars(); } }
        else if (!F.trainB) { F.trainB = true; toast(t('crank.lid')); checkRings(); }
      });
    },
  });

  // ----- BACK: the lever bank (Craftsman, Master), its cover (Master), the true lock (Master) -----
  const ly = -0.35;
  if (DIFF.levers) {
    mk(B(1.0, 0.36, 0.012), M.amber, 0, ly, zMin - 0.006, box);
    DIFF.levers.forEach((want, i) => {
      const lg = new THREE.Group(); lg.position.set(0.3 - i * 0.3, ly, zMin - 0.012); lg.rotation.y = Math.PI; box.add(lg);
      mk(B(0.04, 0.26, 0.004), M.burn, 0, 0, 0.002, lg).castShadow = false;
      const pv = new THREE.Group(); pv.position.z = 0.01; lg.add(pv);
      mk(B(0.036, 0.12, 0.026), M.teal, 0, 0.06, 0, pv);
      mk(new THREE.SphereGeometry(0.022, 14, 10), M.brass, 0, 0.12, 0, pv);
      lg.add(hitProxy(0.22, 0.32, 0.05, 0, 0, 0.018)); // stays under the Master cover
      const L = { s: 1 - want, pv, obj: lg }; levers.push(L); pv.rotation.z = L.s ? 0 : Math.PI;
      part(lg, {
        type: 'tap',
        onTap() {
          L.s ^= 1; animate(pv.rotation, 'z', L.s ? 0 : Math.PI, 0.2); sfx.clack();
          const ok = levers.every((q, j) => q.s === DIFF.levers[j]);
          if (ok && !F.leversOk) setTimeout(() => { sfx.gears(); toast(t('levers.ok')); }, 250);
          F.leversOk = ok;
        },
      });
    });
  }
  if (DIFF.stars) {
    // four wooden stars set flush in the back; the gear train pushes them out, then press them in the right order
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.05 : 0.11; const px = Math.cos(a) * r, pyy = Math.sin(a) * r; if (!i) shape.moveTo(px, pyy); else shape.lineTo(px, pyy); }
    const sg = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false }); sg.translate(0, 0, -0.03);
    STARS.forEach(([sx, sy], i) => {
      const g = new THREE.Group(); g.position.set(sx, sy, zMin); g.rotation.y = Math.PI; box.add(g);
      const ring = mk(new THREE.RingGeometry(0.125, 0.14, 40), M.burn, 0, 0, 0.001, g); ring.castShadow = false;
      const st = mk(sg, M.teal, 0, 0, 0.006, g);
      g.add(hitProxy(0.3, 0.3, 0.03, 0, 0, 0.015));
      const S = { i, st, obj: g, out: false }; starParts.push(S);
      part(g, {
        type: 'tap',
        onTap() {
          if (!S.out || F.starsOk) { sfx.rattle(); toast(t(F.starsOk ? 'stars.ok' : 'stars.flush')); return; }
          if (DIFF.stars[F.starProg] === i) {
            S.out = false; animate(st.position, 'z', 0.006, 0.15); sfx.clack(); F.starProg++;
            if (F.starProg === 4) { F.starsOk = true; setTimeout(() => { sfx.gears(); toast(t('stars.ok')); }, 250); }
          } else { sfx.thunk(); toast(t('stars.wrong')); F.starProg = 0; setTimeout(popStars, 300); }
        },
      });
    });
  }
  if (tier === 2) {
    const cv = mk(B(1.0, 0.42, 0.03), M.amber, 0, ly, zMin - 0.075, box);
    mk(B(0.03, 0.2, 0.006), M.burn, -0.45 * LAYOUT.bx, 0, -0.016, cv).castShadow = false;
    for (const s of [-1, 1]) mk(B(1.95, 0.04, 0.1), M.amber, 0.45 * LAYOUT.bx, ly + s * 0.215, zMin - 0.05, box); // rails on the wall, over the cover's edges
    P.backCover = slidePart(cv, new V3(LAYOUT.bx, 0, 0), 0.95, {
      openMsg: 'levers.found', lock: () => !F.trainA, lockMax: 0.02,
      onTap() { wiggle(this); toast(t(this.lock() ? 'cover.stuck' : 'panel.moves')); },
    });
  }

  // ----- locks: the front one, and in Master the true one behind its shutter -----
  const ky = 0.42;
  const makeLock = (pos, back, real) => {
    const g = new THREE.Group(); g.position.copy(pos); if (back) g.rotation.y = Math.PI; box.add(g);
    const esc = mk(new THREE.CylinderGeometry(0.13, 0.13, 0.016, 40), M.brass, 0, 0, 0.008, g); esc.rotation.x = Math.PI / 2;
    const h1 = mk(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 20), M.hole, 0, 0.022, 0.017, g); h1.rotation.x = Math.PI / 2;
    mk(B(0.024, 0.07, 0.004), M.hole, 0, -0.022, 0.017, g);
    for (let a = 0; a < 4; a++) mk(new THREE.SphereGeometry(0.012, 10, 8), M.brassDark, Math.cos(a * Math.PI / 2 + Math.PI / 4) * 0.1, Math.sin(a * Math.PI / 2 + Math.PI / 4) * 0.1, 0.016, g);
    g.add(back ? hitProxy(0.5, 0.5, 0.03, 0, 0, 0.012) : hitProxy(0.5, 0.5, 0.1, 0, 0, 0.03)); // the back one stays under its shutter
    const holder = new THREE.Group(); holder.position.z = 0.02; g.add(holder);
    const p = part(g, {
      type: 'tap', drop: 'key', real, holder,
      onTap() {
        if (!keyInserted || !real) { sfx.rattle(); toast(real || DIFF.realLockBehind ? t('lock.locked') : t('lock.decor')); return; }
        if (keyTurned) return;
        keyTurned = true; sfx.metal();
        animate(holder.rotation, 'z', -Math.PI / 2, 0.45, () => { sfx.clack(); sfx.gears(); openLid(); });
      },
      onDrop() {
        if (!real) { sfx.rattle(); toast(DIFF.realLockBehind ? t('lock.fake.master') : t('lock.fake')); return false; }
        if (P.shutter && P.shutter.value < P.shutter.max * 0.8) { sfx.wood(); toast(t('shutter.closed')); return false; }
        keyInserted = true;
        const k = keyMesh(); k.rotation.y = Math.PI / 2; k.position.z = KL * 0.2;
        holder.add(k); holder.traverse((o) => (o.userData.part = p));
        holder.position.z = 0.4; animate(holder.position, 'z', 0.02, 0.35, () => sfx.metal());
        toast(DIFF.realLockBehind ? t('lock.real.master') : t('lock.real'));
        return true;
      },
    });
    return p;
  };
  const front = makeLock(new V3(0, ky, z0), false, !DIFF.realLockBehind);
  keyhole = front;
  if (DIFF.realLockBehind) {
    keyhole = makeLock(new V3(0, ky, zMin), true, true);
    for (const s of [-1, 1]) mk(B(1.0, 0.03, 0.045), M.amber, -0.25 * LAYOUT.hx, ky + s * 0.19, zMin - 0.0225, box);
    const sh2 = mk(B(0.36, 0.36, 0.016), M.teal, 0, ky, zMin - 0.032, box);
    mk(new THREE.TorusGeometry(0.07, 0.01, 8, 24), M.burn, 0, 0, -0.009, sh2);
    P.shutter = slidePart(sh2, new V3(-LAYOUT.hx, 0, 0), 0.42, { onTap() { wiggle(this); } });
  }

  // ----- BOTTOM: the engraved code plate, behind a sliding cover from Craftsman up -----
  const plate = mk(new THREE.PlaneGeometry(1.5, 0.88), canvasMat(512, 300, (x) => {
    x.fillStyle = BIRCH_BG; x.fillRect(0, 0, 512, 300);
    x.strokeStyle = BURN; x.fillStyle = BURN; x.lineWidth = 5; x.strokeRect(14, 14, 484, 272); x.lineWidth = 2; x.strokeRect(24, 24, 464, 252);
    x.textAlign = 'center'; x.font = 'italic 30px Georgia, serif'; x.fillText(DIFF.plateTitle, 256, 70);
    const code = DIFF.code;
    code.forEach((n, i) => drawSymbol(x, n, 256 + (i - (code.length - 1) / 2) * 110, 160, 40));
    x.font = 'italic 26px Georgia, serif'; x.fillText(DIFF.plateNote, 256, 248);
  }), 0, yMin - 0.003, 0, box);
  plate.rotation.x = Math.PI / 2;
  if (tier >= 1) {
    const cov = mk(B(1.62, 0.02, 0.98), M.teal, 0, yMin - 0.0115, 0, box);
    for (const s of [-1, 1]) mk(B(0.03, 0.025, 2.0), M.amber, s * 0.825, yMin - 0.0125, 0.35 * LAYOUT.cz, box); // guides
    mk(B(0.3, 0.006, 0.03), M.burn, 0, -0.011, 0.4 * LAYOUT.cz, cov).castShadow = false;
    P.cover = slidePart(cov, new V3(0, 0, LAYOUT.cz), 1.0, { openMsg: 'cover.open', onTap() { wiggle(this); } });
  }

  // ----- LID: engraved top; in Master a ring maze hides the key -----
  lidPivot = new THREE.Group(); lidPivot.position.set(0, yMax, zMin); box.add(lidPivot);
  const lidG = new THREE.Group(); lidG.position.set(0, 0, D / 2); lidPivot.add(lidG);
  board(W, T, D, '+y', M.top, 0, HL - T / 2, 0, lidG);
  board(W, HL - T, T, '+z', M.birch, 0, (HL - T) / 2, D / 2 - T / 2, lidG);
  board(W, HL - T, T, '-z', M.birch, 0, (HL - T) / 2, -D / 2 + T / 2, lidG);
  board(T, HL - T, D - 2 * T, '+x', M.birch, W / 2 - T / 2, (HL - T) / 2, 0, lidG);
  board(T, HL - T, D - 2 * T, '-x', M.birch, -W / 2 + T / 2, (HL - T) / 2, 0, lidG);
  fingers(lidG, HL - T, (HL - T) / 2, 3);
  if (tier === 2) {
    const well = mk(new THREE.CircleGeometry(0.38, 48), M.hole, 0, HL + 0.001, 0, lidG); well.rotation.x = -Math.PI / 2; well.castShadow = false;
    const arrow = mk(new THREE.CircleGeometry(0.04, 3), M.burn, 0, HL + 0.002, 0.45, lidG); arrow.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); arrow.castShadow = false;
    ringKey = makeKey(0.34); ringKey.position.set(0, HL + 0.01, 0); ringKey.rotation.set(-Math.PI / 2, 0, 0.6); ringKey.scale.set(1, 1, 0.55); ringKey.visible = false; lidG.add(ringKey);
    P.key = key = pickPart(ringKey, 'key', () => F.ringsOpen, 'key.found', { id: 'key' });
    ringG = new THREE.Group(); ringG.position.set(0, HL, 0); lidG.add(ringG);
    const centre = mk(new THREE.CylinderGeometry(0.115, 0.115, 0.03, 32), M.amber, 0, 0.015, 0, ringG);
    for (const r of [0, Math.PI / 2]) mk(B(0.17, 0.03, 0.03), M.teal, 0, 0.04, 0, ringG).rotation.y = r;
    part(centre, { type: 'tap', onTap() { sfx.rattle(); toast(t('rings.centre')); } });
    const TARGET = 6;
    [[0.12, 0.2], [0.2, 0.28], [0.28, 0.36]].forEach(([r0, r1], i) => {
      const m = mk(cRing(r0 + 0.004, r1 - 0.004, 0.55), [M.amber, M.birch, M.amber][i], 0, 0, 0, ringG);
      const R = { k: (TARGET - (1 + Math.floor(rnd() * 4)) + 8) % 8, m };
      m.rotation.y = R.k * Math.PI / 4; rings.push(R);
      part(m, {
        type: 'tap',
        onTap() {
          if (F.ringsOpen) return;
          R.k = (R.k + 1) % 8; animate(m.rotation, 'y', m.rotation.y + Math.PI / 4, 0.2); sfx.tick(); sfx.wood();
          checkRings();
        },
      });
    });
    window.__rings = rings;
    checkRings = () => {
      const aligned = rings.every((q) => q.k === TARGET);
      if (!aligned || F.ringsOpen) return;
      if (!F.trainB) { setTimeout(() => { sfx.thunk(); toast(t('rings.held')); }, 250); return; }
      F.ringsOpen = true;
      setTimeout(() => {
        sfx.clack(); sfx.gears(); ringKey.visible = true;
        animate(ringG.position, 'y', HL + 0.08, 0.35, () => animate(ringG.position, 'x', 0.85, 0.6, () => animate(ringG.position, 'y', HL, 0.25, () => { sfx.wood(); toast(t('rings.open')); }))); // lift, slide aside, settle back on the lid
      }, 250);
    };
  }

  // treasure: a faceted gem on the velvet, with a glow and a light beam
  gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0),
    new THREE.MeshPhysicalMaterial({ color: 0x48f0d0, emissive: 0x0d8a72, emissiveIntensity: 0.9, roughness: 0.05, metalness: 0.2, iridescence: 1, flatShading: true }));
  gem.position.set(0, floorY + 0.28, 0); gem.visible = false; box.add(gem);
  gemLight = new THREE.PointLight(0x6fffe6, 0, 5, 2); gemLight.position.copy(gem.position); box.add(gemLight);
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d');
  const gr = gx.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(160,255,235,0.9)'); gr.addColorStop(1, 'rgba(80,255,220,0)');
  gx.fillStyle = gr; gx.fillRect(0, 0, 128, 128);
  glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(1.6, 1.6, 1); gem.add(glow);
}
let checkRings = () => {};
let pinObj = null; const starParts = [];
const STARS = [[-0.75, 0.25], [0.6, 0.38], [0.2, -0.28], [-0.4, -0.45]].map(([x, y]) => [x * LAYOUT.st, y]); // star buttons on the back (box x, y)
function popStars() { starParts.forEach((S) => { S.out = true; animate(S.st.position, 'z', 0.03, 0.25); }); sfx.wood(); }

function openLid() {
  opened = true; gem.visible = true;
  animate(lidPivot.rotation, 'x', -1.9, 1.6, null, easeOutBack);
  animate(gemLight, 'intensity', 6, 1.8);
  animate(glow.material, 'opacity', 0.85, 1.8);
  animate(gem.position, 'y', gem.position.y + 0.75, 2.2, null, easeInOut);
  setTimeout(() => sfx.chime(), 350);
  goView(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, -0.35, 0)));
  setTimeout(showWin, 2600);
}

// ---------- picking ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
// the raycaster also hits hidden objects (a key already in the bag): skip them
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function hitAt(x, y, accept = null, reach = 0.25) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  // a part just behind the chest's surface still counts: fingers are wide and small parts sit in recesses
  const hits = ray.intersectObject(box, true).filter((x) => shown(x.object)); if (!hits.length) return null;
  const h = hits.find((x) => x.object.userData.part && (!accept || accept(x.object.userData.part)) && x.distance - hits[0].distance < reach) || hits[0];
  return { part: h.object.userData.part || null, point: h.point, object: h.object };
}
function toScreen(v) { const p = v.clone().project(camera); return new THREE.Vector2((p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight); }

// ---------- input ----------
const pointers = new Map();
let mode = null, active = null, down = null, twoPrev = null, blockedOnce = false, lastTick = 0;
// Free rotation on every axis (trackball). Gestures turn a target orientation; the frame loop
// glides the chest toward it and keeps a fling spinning with decaying angular velocity.
const vel = new V3(); // angular velocity, world axes, rad/s
const view = { tq: new THREE.Quaternion(), lastMove: 0 };
const HOME = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.32, -0.5, 0));
const tmpQ = new THREE.Quaternion(), tmpV = new V3(), ZAXIS = new V3(0, 0, 1);
function spin(axis, angle) {
  view.tq.premultiply(tmpQ.setFromAxisAngle(axis, angle)).normalize();
  const now = performance.now(), dt = THREE.MathUtils.clamp((now - view.lastMove) / 1000, 0.008, 0.1); view.lastMove = now;
  vel.multiplyScalar(0.4).addScaledVector(axis, (angle / dt) * 0.6);
}
function rotateBox(dx, dy) {
  const len = Math.hypot(dx, dy); if (len < 0.01) return;
  spin(tmpV.set(dy / len, dx / len, 0), len * 0.0085);
}
function twistBox(angle) { if (Math.abs(angle) > 0.0005) spin(ZAXIS, -angle); }
function goView(q) { view.tq.copy(q); if (view.tq.dot(box.quaternion) < 0) view.tq.set(-q.x, -q.y, -q.z, -q.w); vel.set(0, 0, 0); }
// the 24 orientations where every side of the chest is square to the screen
const SQUARE = (() => {
  const out = [], e = new THREE.Euler(), q = new THREE.Quaternion(), r = Math.PI / 2;
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) for (let z = 0; z < 4; z++) {
    q.setFromEuler(e.set(x * r, y * r, z * r));
    if (!out.some((o) => Math.abs(o.dot(q)) > 0.999)) out.push(q.clone());
  }
  return out;
})();
// triple tap on the chest or empty space: snap the nearest side square to you <-> back to the start view
let taps = [];
function viewTap() {
  const now = performance.now(); taps = taps.filter((t) => now - t < 700); taps.push(now);
  if (taps.length < 3) return;
  taps = [];
  const near = SQUARE.reduce((best, q) => (Math.abs(q.dot(view.tq)) > Math.abs(best.dot(view.tq)) ? q : best));
  if (Math.abs(near.dot(view.tq)) > 0.9995) { goView(HOME); toast(t('view.start')); } else { goView(near); toast(t('view.face')); }
  sfx.tick();
}
function twoState() {
  const [a, b] = [...pointers.values()];
  return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x) };
}
let started = false;

canvas.addEventListener('pointerdown', (e) => {
  if (!started || opened) return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) { cancelSingle(); mode = 'two'; twoPrev = twoState(); return; }
  if (pointers.size > 2) return;
  vel.set(0, 0, 0);
  down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
  // a lock sits just under the lid's lip: from above, the lip covers part of it, so reach a little further for locks
  // (only when nothing else is under the finger: a panel in front of an empty peg must still slide)
  active = hitAt(e.clientX, e.clientY)?.part || hitAt(e.clientX, e.clientY, (q) => !!q.drop, 0.6)?.part || null;
  blockedOnce = false; lastTick = active?.value ?? 0;
  if (active?.type === 'slide') mode = 'slide';
  else if (active?.type === 'pick' && active.available()) mode = 'pick-wait';
  else mode = 'rotate';
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (mode === 'two' && pointers.size === 2) {
    const s = twoState(); const mx = s.cx - twoPrev.cx, my = s.cy - twoPrev.cy;
    rotateBox(mx, my);
    let da = s.ang - twoPrev.ang; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    twistBox(da);
    if (twoPrev.d > 10 && Math.abs(s.d - twoPrev.d) > 0.6) { zoom = THREE.MathUtils.clamp(zoom * (twoPrev.d / s.d), 0.45, 1.5); fitCamera(); }
    twoPrev = s; return;
  }
  if (!down) return;
  down.moved += Math.hypot(dx, dy);
  if (mode === 'rotate') rotateBox(dx, dy);
  else if (mode === 'slide') dragSlide(active, dx, dy);
  else if (mode === 'pick-wait' && down.moved > 8) { startCarry(e.clientX, e.clientY); mode = 'carry'; }
  else if (mode === 'carry') moveCarry(e.clientX, e.clientY);
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (mode === 'two') { if (pointers.size === 0) { mode = null; if (performance.now() - view.lastMove > 80) vel.set(0, 0, 0); } return; }
  if (!down) return;
  const isTap = down.moved < 8 && performance.now() - down.t < 400;
  if (isTap && active?.onTap) active.onTap();
  else if (isTap && !active) viewTap();
  if (mode === 'rotate' && performance.now() - view.lastMove > 80) vel.set(0, 0, 0); // held still before lifting: no fling
  if (mode === 'slide') releaseSlide(active);
  if (mode === 'carry') endCarry(e.clientX, e.clientY);
  if (mode !== 'rotate') vel.set(0, 0, 0);
  mode = null; active = null; down = null;
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom = THREE.MathUtils.clamp(zoom * (1 + e.deltaY * 0.001), 0.45, 1.5); fitCamera(); }, { passive: false });
function cancelSingle() {
  if (mode === 'slide') releaseSlide(active);
  if (mode === 'carry') returnCarry();
  mode = null; active = null; down = null;
}

function dragSlide(p, dx, dy) {
  const par = p.obj.parent;
  const w0 = par.localToWorld(p.base.clone().addScaledVector(p.axis, p.value));
  const w1 = par.localToWorld(p.base.clone().addScaledVector(p.axis, p.value + 1));
  const dir = toScreen(w1).sub(toScreen(w0));
  const len2 = dir.lengthSq(); if (len2 < 400) return;
  const du = (dx * dir.x + dy * dir.y) / len2;
  const locked = p.lock && p.lock(); const max = locked ? p.lockMax : p.max;
  const v = THREE.MathUtils.clamp(p.value + du, p.min, max);
  if (locked && v >= max && du > 0 && !blockedOnce) { blockedOnce = true; sfx.thunk(); toast(t('blocked')); }
  if (Math.abs(v - lastTick) > 0.08) { lastTick = v; sfx.tick(); }
  const wasAtMax = p.value >= p.max - 0.001;
  setSlide(p, v);
  if (!wasAtMax && v >= p.max - 0.001) { sfx.clack(); onSlideOpen(p); }
}
function releaseSlide(p) {
  const target = p.value > (p.min + p.max) / 2 && !(p.lock && p.lock()) ? p.max : p.min;
  if (Math.abs(target - p.value) > 0.001) {
    const st = { v: p.value }; const tw = animate(st, 'v', target, 0.15);
    tw.onStep = () => setSlide(p, st.v);
    tw.done = () => { if (target === p.max) { sfx.clack(); onSlideOpen(p); } else sfx.wood(); };
  }
}
function onSlideOpen(p) {
  if (p.opened) return;
  p.opened = true;
  if (p.openMsg) setTimeout(() => toast(t(p.openMsg)), 200);
}

// carrying a loose object (key, gear) off the chest
const carryPlane = new THREE.Plane(), carryHit = new V3();
let carried = null;
const edge = (x, y) => y > innerHeight - 140 || x < 40 || x > innerWidth - 40 || y < 40;
function startCarry(x, y) {
  carried = active; const o = carried.obj;
  sfx.pickup();
  scene.attach(o); o.scale.multiplyScalar(1.15);
  const wp = o.getWorldPosition(new V3());
  carryPlane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new V3()).negate(), wp.add(new V3(0, 0, 0.8)));
  moveCarry(x, y);
}
function moveCarry(x, y) {
  const o = carried.obj;
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  if (ray.ray.intersectPlane(carryPlane, carryHit)) o.position.copy(carryHit);
  o.rotation.set(0.35, 0.25, 0.15);
  const near = edge(x, y);
  document.querySelectorAll('.slot').forEach((s) => s.classList.toggle('glow', near && !s.classList.contains('full')));
}
function endCarry(x, y) {
  document.querySelectorAll('.slot').forEach((s) => s.classList.remove('glow'));
  if (!edge(x, y)) { returnCarry(); return; }
  const p = carried; carried = null;
  scene.remove(p.obj); p.obj.traverse((o) => (o.userData.part = null));
  bag.push(p.item); renderBag(); sfx.bag(); toast(t('bag.' + p.item));
  F.got.add(p.id);
  parts.splice(parts.indexOf(p), 1);
}
function returnCarry() {
  const p = carried; if (!p) return; carried = null;
  const h = p.home; h.parent.attach(p.obj); p.obj.position.copy(h.p); p.obj.quaternion.copy(h.q); p.obj.scale.copy(h.s);
  sfx.wood(); toast(t('bag.howto'));
}

// dragging from the bag onto the chest
const ghost = $('#ghost');
document.querySelectorAll('.slot').forEach((slot) => {
  slot.addEventListener('pointerdown', (e) => {
    const i = +slot.dataset.i; const item = bag[i]; if (!item || opened) return;
    slot.setPointerCapture(e.pointerId);
    ghost.innerHTML = ICONS[item]; ghost.style.display = 'grid';
    ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
    const move = (ev) => { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; };
    const up = (ev) => {
      slot.removeEventListener('pointermove', move); slot.removeEventListener('pointerup', up); slot.removeEventListener('pointercancel', up);
      ghost.style.display = 'none';
      const h = hitAt(ev.clientX, ev.clientY, (q) => q.drop === item, 0.6); // a lock half hidden by the lid still takes the key
      if (h?.part?.drop === item) { if (h.part.onDrop()) { bag.splice(i, 1); renderBag(); } }
      else if (h) { sfx.wood(); toast(t('wrong.place')); }
    };
    slot.addEventListener('pointermove', move); slot.addEventListener('pointerup', up); slot.addEventListener('pointercancel', up);
  });
});

// ---------- hints ----------
let hintsUsed = 0; const hintLevel = {};
const opened_ = (p) => !!p?.opened;
const DONE = {
  strip: () => opened_(strip), cover: () => opened_(P.cover), dial: () => F.got.has('dialSet'),
  dial0: () => dials[0]?.pos === DIFF.code[0], dial1: () => dials[1]?.pos === DIFF.code[1], dial2: () => dials[2]?.pos === DIFF.code[2],
  panelR: () => opened_(panel), gearA: () => F.got.has('gearA'), latch: () => F.latch || opened_(P.panelL), flip: () => F.pinOut || opened_(P.panelL),
  star0: () => F.starProg > 0 || F.starsOk, star1: () => F.starProg > 1 || F.starsOk, star2: () => F.starProg > 2 || F.starsOk, star3: () => F.starsOk, panelL: () => opened_(P.panelL),
  peg1: () => F.peg1, peg2: () => F.peg2, crank: () => F.trainA, crankA: () => F.trainA, crankB: () => F.trainB,
  backCover: () => opened_(P.backCover), lever0: () => levers[0]?.s === DIFF.levers?.[0], lever1: () => levers[1]?.s === DIFF.levers?.[1], lever2: () => levers[2]?.s === DIFF.levers?.[2],
  drawer: () => opened_(P.drawer), gearB: () => F.got.has('gearB'), rings: () => F.ringsOpen, key: () => F.got.has('key'),
  shutter: () => opened_(P.shutter), insert: () => keyInserted, turn: () => keyTurned,
};
const steps = () => STEPS[MODE];
function stage() { return steps().find((id) => !DONE[id]()) || 'turn'; }
function stepsDone() { return steps().filter((id) => DONE[id]()).length; }
function hintFor(id) {
  if (id === 'dial' && DIFF.tier > 0) return t('h.dial.code');
  if (/^lever/.test(id)) return t('h.levers');
  if (/^star/.test(id)) return t('h.stars');
  return t('h.' + id);
}
$('#hintBtn').addEventListener('click', () => {
  if (hintsUsed >= DIFF.hints) { $('#hintText').textContent = t('hint.none'); $('#hint').classList.remove('hidden'); return; }
  const s = stage(); const l = hintLevel[s] ?? 0;
  const lines = hintFor(s); $('#hintText').textContent = Array.isArray(lines) ? lines[Math.min(l, 2)] : lines;
  hintLevel[s] = l + 1; hintsUsed++;
  $('#hint').classList.remove('hidden');
});
$('#hintClose').addEventListener('click', () => $('#hint').classList.add('hidden'));

// ---------- start / win ----------
let t0 = 0, elapsed = 0;
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const winVid = $('#winVid');
function renderModes() {
  document.querySelectorAll('.mode').forEach((b) => {
    const best = store.get('best.' + b.dataset.mode);
    b.querySelector('.best').textContent = best ? t('best', { t: fmt(best) }) : t('blurb.' + b.dataset.mode);
    b.classList.toggle('done', !!best);
  });
}
let step = '';
// what has to happen inside the tap itself (iOS only allows sound, video and fullscreen from a gesture)
function unlockMedia(mode) {
  try { actx().resume?.(); } catch (_) { /* sound is optional */ }
  // unlock the win video for sound on iOS: it must first be played inside a tap
  try { winVid.src = DIFFS[mode].video; winVid.muted = false; const p = winVid.play(); p?.then?.(() => { winVid.pause(); winVid.currentTime = 0; }).catch?.(() => {}); } catch (_) { /* optional */ }
  const el = document.documentElement;
  try { const r = (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el); r?.catch?.(() => {}); } catch (_) { /* iOS Safari */ }
}
function startGame(mode) {
  step = 'mode'; MODE = mode; DIFF = DIFFS[mode];
  if (!winVid.src.endsWith(DIFF.video)) winVid.src = DIFF.video; // started without a tap (next-difficulty button)
  step = 'menu'; $('#start').classList.add('leaving'); setTimeout(() => $('#start').classList.add('hidden'), 450);
  $('#hud').classList.remove('hidden'); $('#bag').classList.remove('hidden');
  step = 'build'; build(models);
  step = 'scene'; box.quaternion.setFromEuler(new THREE.Euler(0.3, -0.6, 0)); goView(HOME);
  try { $('#introVid').pause(); } catch (_) { /* optional */ }
  $('#level').textContent = t('level', { mode: DIFF.label });
  $('#hintBtn').classList.toggle('hidden', DIFF.hints === 0);
  document.body.classList.add('playing');
  started = true; t0 = performance.now(); try { sfx.wood(); } catch (_) { /* optional */ }
  setTimeout(() => toast(DIFF.realLockBehind ? t('start.master') : t('start.normal')), 900);
  step = '';
}
applyStatic();
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => { setLang(b.dataset.lang); renderModes(); }));
// mode buttons press in under the finger, flash, then the menu fades into the game
let launching = false;
document.querySelectorAll('.mode').forEach((b) => {
  const up = () => b.classList.remove('pressed');
  b.addEventListener('pointerdown', () => { if (!launching) { b.classList.add('pressed'); try { sfx.tick(); } catch (_) { /* optional */ } } });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => b.addEventListener(ev, up));
});
document.querySelectorAll('.mode').forEach((b) => b.addEventListener('click', () => {
  if (!models) { toast(t('still.loading')); return; }
  if (launching) return;
  launching = true;
  unlockMedia(b.dataset.mode);
  b.classList.add('go'); $('#modes').classList.add('launch');
  try { sfx.clack(); } catch (_) { /* optional */ }
  setTimeout(() => {
  try { startGame(b.dataset.mode); } catch (e) { console.error(e); window.__bootErr?.('Start failed at ' + step + ': ' + (e?.message || e) + (e?.stack ? '\n' + String(e.stack).split('\n').slice(0, 3).join('\n') : '')); }
  }, 280);
}));
renderModes();
function showWin() {
  const wrap = $('#winVideo');
  const finish = () => {
    wrap.classList.add('hidden'); winVid.pause();
    const prev = store.get('best.' + MODE); const record = !prev || elapsed < prev;
    if (record) store.set('best.' + MODE, Math.round(elapsed));
    $('#winTitle').textContent = MODE === 'master' ? t('win.master') : t('win.solved');
    $('#winStats').textContent = t('win.stats', { mode: DIFF.label, t: fmt(elapsed), hints: hintsText(hintsUsed) }) + (record ? t('win.record') : '');
    const next = MODE === 'apprentice' ? 'craftsman' : MODE === 'craftsman' ? 'master' : null;
    $('#nextBtn').classList.toggle('hidden', !next);
    if (next) $('#nextBtn').textContent = t('try', { mode: DIFFS[next].label });
    $('#nextBtn').dataset.next = next || '';
    $('#win').classList.remove('hidden');
  };
  wrap.classList.remove('hidden');
  winVid.currentTime = 0;
  winVid.onended = finish; $('#skipVid').onclick = finish;
  winVid.play().catch(() => { winVid.muted = true; winVid.play().catch(finish); });
}
$('#againBtn').addEventListener('click', () => { location.hash = ''; location.reload(); });
$('#nextBtn').addEventListener('click', (e) => { store.set('autostart', e.target.dataset.next); location.reload(); });

// compile the chest's shaders while the player reads the menu, so the first frame of a game is quick
function warmShaders() {
  try {
    const tmp = new THREE.Group(); tmp.position.set(0, -50, 0);
    if (models.keyGltf) tmp.add(models.keyGltf.scene.clone(true));
    for (const m of Object.values(M)) if (m?.isMaterial) tmp.add(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), m));
    scene.add(tmp);
    const done = () => scene.remove(tmp);
    (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))).then(done, done);
  } catch (e) { console.warn('shader warm-up skipped', e); }
}

// ---------- load ----------
// progress: the manager counts every file (models and their textures); the bar glides toward it
const EXPECTED_FILES = 9; // the key model + its 3 textures + 5 wood textures
// the model files carry most of the weight: follow their bytes (sizes as shipped), then count the textures
const MODEL_BYTES = { 'key.gltf.json': 450850 };
const gotBytes = {}; let filesFrac = 0;
let loadTarget = 0, loadShown = 0, loadFailed = false;
function updateTarget() {
  const all = Object.values(MODEL_BYTES).reduce((a, b) => a + b, 0);
  const got = Object.keys(MODEL_BYTES).reduce((a, k) => a + Math.min(gotBytes[k] || 0, MODEL_BYTES[k]), 0);
  loadTarget = Math.max(loadTarget, 0.7 * got / all + 0.3 * filesFrac);
}
manager.onProgress = (url, done, total) => { filesFrac = done / Math.max(total, EXPECTED_FILES); updateTarget(); };
function loadTick() {
  if (loadFailed) return;
  const goal = models ? 1 : Math.min(0.97, loadTarget + 0.03); // creep a little ahead so it never looks stuck
  loadShown += (goal - loadShown) * (models ? 0.25 : 0.08);
  const pct = models && goal - loadShown < 0.005 ? 100 : Math.min(99, Math.round(loadShown * 100));
  $('#loadFill').style.width = pct + '%'; $('#loadPct').textContent = pct + '%';
  $('#loadMsg').textContent = models ? t('load.ready') : t('load.' + Math.min(4, Math.floor(loadShown * 5)));
  if (pct === 100) { setTimeout(() => $('#modes').classList.remove('loading'), 250); return; }
  requestAnimationFrame(loadTick);
}
requestAnimationFrame(loadTick);
const gltf = new GLTFLoader(manager);
const loadGLB = (url) => new Promise((res) => gltf.load(url, (g) => res(g), (e) => { gotBytes[url.split('/').pop()] = e.loaded; updateTarget(); }, (e) => { console.error(url, e); window.__bootErr?.('Load failed: ' + url.split('/').pop() + ' — ' + (e?.message || e)); res(null); }));
let models = null;
window.__bbBooted = true;
// the chest is built in code; only the key is a model. Wait for the wood textures too.
const texturesReady = new Promise((res) => { const prev = manager.onLoad; manager.onLoad = () => { prev?.(); res(); }; });
Promise.all([loadGLB('assets/models/key.gltf.json'), texturesReady]).then(([k]) => {
  if (!k) { loadFailed = true; $('#loadMsg').textContent = t('load.failed'); return; }
  models = { keyGltf: k };
  k.scene.traverse((o) => { if (o.isMesh && !o.geometry.boundsTree) o.geometry.computeBoundsTree(); });
  warmShaders();
  window.__bb.ready = true;
  const auto = store.get('autostart'); store.set('autostart', null);
  if (auto && DIFFS[auto]) startGame(auto);
});

// ---------- loop ----------
const clock = new THREE.Clock();
let progT = 0, progN = -1;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (started && !opened) { elapsed = (performance.now() - t0) / 1000; $('#timer').textContent = fmt(elapsed); }
  if (started && (progT -= dt) < 0) {
    progT = 0.2; const n = stepsDone(), total = steps().length;
    if (n !== progN) {
      if (n > progN && progN >= 0) { const el = $('#prog'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
      progN = n; $('#progTxt').textContent = t('steps', { n, total }); $('#progFill').style.width = (100 * n / total) + '%';
    }
  }
  if (!started) view.tq.premultiply(tmpQ.setFromAxisAngle(tmpV.set(0, 1, 0), dt * 0.25));
  const sp = vel.length();
  if (mode !== 'rotate' && mode !== 'two' && sp > 0.02) {
    view.tq.premultiply(tmpQ.setFromAxisAngle(tmpV.copy(vel).divideScalar(sp), sp * dt)).normalize();
    vel.multiplyScalar(Math.exp(-dt * 4.5));
  }
  box.quaternion.slerp(view.tq, 1 - Math.exp(-dt * 22));
  if (started && pinObj && !F.pinOut && P.panelL && P.panelL.value < 0.05 && tmpV.set(0, 1, 0).applyQuaternion(box.quaternion).y < -0.55) {
    F.pinOut = true; animate(pinObj.position, 'y', pinObj.position.y + 0.07, 0.22, () => { sfx.metal(); toast(t('pin.drop')); });
  }
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; tw.t = Math.min(1, tw.t + dt / tw.dur);
    tw.obj[tw.prop] = tw.from + (tw.to - tw.from) * tw.ease(tw.t);
    tw.onStep?.();
    if (tw.t >= 1) { tweens.splice(i, 1); tw.done?.(); }
  }
  if (gem?.visible) { gem.rotation.y += dt * 1.1; gem.rotation.x += dt * 0.4; }
  const pa = dust.geometry.attributes.position, spd = dust.userData.spd;
  for (let i = 0; i < spd.length; i++) { let y = pa.getY(i) + spd[i] * dt; if (y > 4.5) y = -1.5; pa.setY(i, y); pa.setX(i, pa.getX(i) + Math.sin(y * 2 + i) * 0.002); }
  pa.needsUpdate = true;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); fitCamera();
  renderer.setSize(innerWidth, innerHeight);
});
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
// debug hook for automated checks
window.__bb = { hitsAt: (x, y) => { ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObject(box, true).slice(0, 6).map((h) => { const n = []; let o = h.object; while (o && o !== box) { n.push(o.name || o.type); o = o.parent; } return [n.join('<'), +h.distance.toFixed(3), !!h.object.userData.part]; }); }, hitAt: (x, y) => { const h = hitAt(x, y); return h ? (h.part ? (h.part === keyhole ? "keyhole" : h.part.type) : h.object?.name || "mesh") : null; }, get strip() { return strip; }, get panel() { return panel; }, get key() { return key; }, get keyhole() { return keyhole; }, stage: () => stage(), start: (m) => startGame(m), stopSpin: () => { vel.set(0, 0, 0); }, view, goView, viewTap, setView: (x, y) => { box.rotation.set(x, y, 0); goView(box.quaternion); }, get code() { return DIFF.code; }, get dials() { return dials.map((d) => d.pos); }, get dialObjs() { return dials.map((d) => d.obj); }, get dialOn() { return dialOn; }, box, camera, P, F, get levers() { return levers; }, get rings() { return rings; }, steps: () => steps(), done: (id) => DONE[id](), stepsDone: () => stepsDone(), get mode() { return MODE; }, LAYOUT, SEED, get stars() { return starParts; }, get diff() { return DIFF; } };
