// Bizee Brain — Puzzle 01: The Slider Box
// Controls: 2 fingers rotate/pinch, 1 finger slides a part on its groove, tap = binary action,
// drag a loose object off the screen to store it in the bag.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const $ = (s) => document.querySelector(s);

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('#stage').appendChild(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0907);
scene.fog = new THREE.Fog(0x0d0907, 12, 26);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
let zoom = 1;
function fitCamera() {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const need = 4.4; // world units that must fit across the narrow side
  const base = Math.max(need / (2 * t), need / (2 * t * camera.aspect));
  const d = base * zoom;
  camera.position.set(0, d * 0.16, d);
  camera.lookAt(0, 0, 0);
}
fitCamera();

// lights: warm desk lamp + cool rim + soft fill
scene.add(new THREE.HemisphereLight(0xffe2c0, 0x1a0f0a, 0.4));
const lamp = new THREE.SpotLight(0xffc98a, 260, 40, 0.55, 0.6, 1.7);
lamp.position.set(-3.5, 7, 4.5);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
lamp.shadow.bias = -0.0003;
lamp.shadow.normalBias = 0.02;
scene.add(lamp, lamp.target);
const rim = new THREE.DirectionalLight(0x9fb8ff, 0.9);
rim.position.set(5, 3, -6);
scene.add(rim);
const fill = new THREE.DirectionalLight(0xffe0c0, 0.55);
fill.position.set(3, 1.5, 7);
scene.add(fill);

// ---------- procedural textures ----------
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function woodTex(base, dark, seed, lines = 190) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < lines; i++) {
    const y = r() * 560 - 24, amp = 2 + r() * 7, f = 0.004 + r() * 0.018, ph = r() * 6;
    g.strokeStyle = dark; g.globalAlpha = 0.04 + r() * 0.14; g.lineWidth = 0.6 + r() * 2.6;
    g.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const yy = y + Math.sin(x * f + ph) * amp + Math.sin(x * 0.045 + ph * 2) * 0.9;
      x ? g.lineTo(x, yy) : g.moveTo(x, yy);
    }
    g.stroke();
  }
  // pores
  g.globalAlpha = 0.08; g.fillStyle = dark;
  for (let i = 0; i < 2500; i++) g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1);
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function feltTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); const r = rng(3);
  g.fillStyle = '#5a1010'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() > 0.5 ? '#6e1616' : '#470b0b'; g.globalAlpha = 0.35;
    g.fillRect(r() * 256, r() * 256, 1, 1 + r() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10);
  return t;
}

const M = {
  walnut: new THREE.MeshPhysicalMaterial({ map: woodTex('#5b3520', '#22100a', 7), roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.3 }),
  maple: new THREE.MeshPhysicalMaterial({ map: woodTex('#b07a42', '#5b3418', 11, 150), roughness: 0.48, clearcoat: 0.4, clearcoatRoughness: 0.3 }),
  ebony: new THREE.MeshPhysicalMaterial({ map: woodTex('#2a1a12', '#0a0504', 5, 120), roughness: 0.4, clearcoat: 0.5 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xd2a650, metalness: 1, roughness: 0.28 }),
  brassDark: new THREE.MeshStandardMaterial({ color: 0x8a6626, metalness: 1, roughness: 0.4 }),
  hole: new THREE.MeshStandardMaterial({ color: 0x050302, roughness: 1 }),
  velvet: new THREE.MeshStandardMaterial({ color: 0x0f3a2a, roughness: 1 }),
  felt: new THREE.MeshStandardMaterial({ map: feltTex(), roughness: 0.95 }),
};

// table
const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M.felt);
table.rotation.x = -Math.PI / 2; table.position.y = -2.1; table.receiveShadow = true;
scene.add(table);

// ---------- the box ----------
const box = new THREE.Group();
scene.add(box);
const W = 3, D = 2, T = 0.12, yb = -0.7, yt = 0.4, H = yt - yb, cy = (yb + yt) / 2;
function mk(geo, mat, x, y, z, parent = box) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

mk(B(W, T, D), M.walnut, 0, yb + T / 2, 0);
mk(B(W, H, T), M.walnut, 0, cy, D / 2 - T / 2);
mk(B(W, H, T), M.walnut, 0, cy, -D / 2 + T / 2);
mk(B(T, H, D - 2 * T), M.walnut, -W / 2 + T / 2, cy, 0);
mk(B(T, H, D - 2 * T), M.walnut, W / 2 - T / 2, cy, 0);
mk(B(W - 2 * T, 0.02, D - 2 * T), M.velvet, 0, yb + T + 0.01, 0); // lining
// base plinth
mk(B(W + 0.1, 0.1, D + 0.1), M.ebony, 0, yb - 0.05, 0);
// brass feet + corners
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  const f = mk(new THREE.SphereGeometry(0.08, 20, 14), M.brass, sx * (W / 2 - 0.1), yb - 0.13, sz * (D / 2 - 0.1));
  f.scale.y = 0.7;
  mk(B(0.1, H - 0.02, 0.1), M.brassDark, sx * (W / 2 + 0.005), cy, sz * (D / 2 + 0.005)).scale.set(0.35, 1, 0.35);
}

// lid (hinged at the back top edge)
const lidPivot = new THREE.Group(); lidPivot.position.set(0, yt, -D / 2); box.add(lidPivot);
mk(B(W + 0.06, 0.3, D + 0.06), M.walnut, 0, 0.15, D / 2, lidPivot);
mk(B(W - 0.5, 0.02, D - 0.5), M.maple, 0, 0.305, D / 2, lidPivot); // inlay
mk(B(W - 0.7, 0.022, D - 0.7), M.ebony, 0, 0.306, D / 2, lidPivot);
mk(new THREE.CylinderGeometry(0.16, 0.16, 0.024, 40), M.brass, 0, 0.31, D / 2, lidPivot); // medallion
mk(B(W + 0.07, 0.03, 0.03), M.brassDark, 0, 0.0, D + 0.03, lidPivot); // lip trim

// treasure inside
const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1),
  new THREE.MeshPhysicalMaterial({ color: 0x41e0c0, emissive: 0x0f6a58, emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.1, flatShading: true }));
gem.position.set(0, yb + T + 0.25, 0); gem.visible = false; box.add(gem);
const gemLight = new THREE.PointLight(0x5fffe0, 0, 4, 2); gemLight.position.copy(gem.position); box.add(gemLight);

// invisible, generous touch targets (a finger is much bigger than a key)
const proxyMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
function hitProxy(w, h, d, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(B(w, h, d), proxyMat); m.position.set(x, y, z); return m; }

// --- interactive parts ---
const parts = [];
function part(obj, def) { const p = { obj, ...def }; obj.traverse((o) => (o.userData.part = p)); parts.push(p); return p; }

// 1) lower front strip — slides right on a groove
mk(B(2.8, 0.035, 0.012), M.hole, 0, -0.38, D / 2 + 0.006); // groove
const stripObj = mk(B(1.15, 0.22, 0.05), M.maple, -0.72, -0.38, D / 2 + 0.045);
mk(B(0.04, 0.12, 0.01), M.brass, -0.4, 0, 0.03, stripObj).castShadow = false; // finger notch hint (subtle)
const strip = part(stripObj, {
  type: 'slide', axis: new THREE.Vector3(1, 0, 0), base: stripObj.position.clone(), min: 0, max: 1.2, value: 0,
  onTap() { wiggle(this); toast('This strip feels a little loose…'); },
});

// 2) brass dial hidden under the strip
const dial = new THREE.Group(); dial.position.set(-1.0, -0.38, D / 2 + 0.002); box.add(dial);
dial.add(hitProxy(0.3, 0.26, 0.03, 0, 0, 0.01));
mk(B(0.17, 0.17, 0.012), M.brassDark, 0, 0, 0.004, dial);
const knob = new THREE.Group(); knob.position.z = 0.014; dial.add(knob);
const disc = mk(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 32), M.brass, 0, 0, 0, knob); disc.rotation.x = Math.PI / 2;
mk(B(0.012, 0.1, 0.006), M.hole, 0, 0.0, 0.008, knob);
let dialOn = false;
part(dial, {
  type: 'tap',
  onTap() {
    if (strip.value < 0.5) return;
    dialOn = !dialOn; animate(knob.rotation, 'z', dialOn ? -Math.PI / 2 : 0, 0.18);
    sfx.metal();
    if (dialOn) setTimeout(() => { sfx.clack(); toast('Something clicked inside the box…'); }, 250);
  },
});

// 3) right end panel — slides toward the back, only once the dial is turned
mk(B(0.012, 0.035, 1.8), M.hole, W / 2 + 0.006, cy + 0.42, -0.1); // upper groove
mk(B(0.012, 0.035, 1.8), M.hole, W / 2 + 0.006, cy - 0.42, -0.1); // lower groove
const recess = mk(new THREE.PlaneGeometry(0.62, 0.36), M.hole, W / 2 + 0.002, cy, 0.36); recess.rotation.y = Math.PI / 2;
const panelObj = mk(B(0.05, 0.8, 1.5), M.maple, W / 2 + 0.045, cy, 0);
mk(B(0.01, 0.5, 0.04), M.brass, 0.028, 0, -0.55, panelObj).castShadow = false; // pull
const panel = part(panelObj, {
  type: 'slide', axis: new THREE.Vector3(0, 0, -1), base: panelObj.position.clone(), min: 0, max: 0.9, value: 0,
  lock: () => !dialOn, lockMax: 0.035,
  onTap() { wiggle(this); toast(dialOn ? 'The side panel moves now.' : 'The side panel won\'t budge.'); },
});

// 4) the key, lying in the recess
function makeKey() {
  const k = new THREE.Group();
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 12, 32), M.brass);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.3, 14), M.brass);
  shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.22;
  const bit = new THREE.Mesh(B(0.07, 0.07, 0.02), M.brass); bit.position.set(0.33, -0.045, 0);
  const bit2 = new THREE.Mesh(B(0.02, 0.04, 0.02), M.brass); bit2.position.set(0.28, -0.035, 0);
  for (const m of [bow, shaft, bit, bit2]) { m.castShadow = true; k.add(m); }
  k.add(hitProxy(0.5, 0.2, 0.12, 0.17, -0.01, 0)); // generous finger target
  return k;
}
const keyObj = makeKey();
keyObj.position.set(W / 2 + 0.009, cy, 0.18); keyObj.rotation.y = -Math.PI / 2; keyObj.scale.set(1, 1, 0.4);
box.add(keyObj);
const keyHome = { p: keyObj.position.clone(), q: keyObj.quaternion.clone(), s: keyObj.scale.clone() };
const key = part(keyObj, {
  type: 'pick', item: 'key',
  available: () => panel.value > 0.6,
  onTap() { toast('A small brass key. Drag it off the screen to keep it.'); },
});

// 5) keyhole on the front
const escut = new THREE.Group(); escut.position.set(0, 0.12, D / 2); box.add(escut);
const plate = mk(new THREE.CylinderGeometry(0.12, 0.12, 0.014, 40), M.brass, 0, 0, 0.007, escut); plate.rotation.x = Math.PI / 2;
const kh1 = mk(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 20), M.hole, 0, 0.02, 0.0145, escut); kh1.rotation.x = Math.PI / 2;
mk(B(0.024, 0.07, 0.004), M.hole, 0, -0.025, 0.0145, escut);
escut.add(hitProxy(0.36, 0.36, 0.05, 0, 0, 0.02));
let keyInserted = false, keyTurned = false, insertedKey = null;
const keyhole = part(escut, {
  type: 'tap', drop: 'key',
  onTap() {
    if (!keyInserted) { sfx.rattle(); toast('Locked. There\'s a keyhole…'); return; }
    if (keyTurned) return;
    keyTurned = true; sfx.metal();
    animate(insertedKey.rotation, 'x', insertedKey.rotation.x - Math.PI / 2, 0.35, () => { sfx.clack(); openLid(); });
  },
  onDrop() {
    keyInserted = true; insertedKey = makeKey();
    insertedKey.rotation.y = Math.PI / 2; insertedKey.position.set(0, 0.0, 0.36);
    escut.add(insertedKey); insertedKey.traverse((o) => (o.userData.part = keyhole));
    sfx.metal(); toast('The key fits.');
    return true;
  },
});

const solved = { strip: false, panel: false };
let opened = false;
function openLid() {
  opened = true;
  gem.visible = true;
  animate(lidPivot.rotation, 'x', -1.95, 1.4, null, easeOutBack);
  animate(gemLight, 'intensity', 4, 1.6);
  animate(gem.position, 'y', yb + T + 0.75, 2.0);
  setTimeout(() => sfx.chime(), 300);
  // turn box toward the camera nicely
  setTimeout(showWin, 2300);
}

// ---------- tiny tween system ----------
const tweens = [];
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function animate(obj, prop, to, dur, done, ease = easeOut) {
  tweens.push({ obj, prop, from: obj[prop], to, dur, t: 0, done, ease });
}
function wiggle(p) {
  if (p.type !== 'slide') return;
  const v = p.value; setSlide(p, Math.min(p.max, v + 0.03));
  setTimeout(() => setSlide(p, v), 90); sfx.wood();
}

// ---------- audio (synthesised, no files) ----------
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
  chime: () => [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 1.2, 0.09), i * 120)),
};

// ---------- UI helpers ----------
let toastT;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200);
}
const KEY_SVG = `<svg viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#f3d58a"/><stop offset="1" stop-color="#a77a2c"/></linearGradient></defs>
<circle cx="16" cy="32" r="10" fill="none" stroke="url(#g)" stroke-width="5"/><rect x="25" y="29.5" width="32" height="5" rx="2" fill="url(#g)"/>
<rect x="46" y="34" width="9" height="10" fill="url(#g)"/><rect x="39" y="34" width="4" height="6" fill="url(#g)"/></svg>`;
const ICONS = { key: KEY_SVG };
const bag = [];
function renderBag() {
  document.querySelectorAll('.slot').forEach((s, i) => {
    s.innerHTML = bag[i] ? ICONS[bag[i]] : ''; s.classList.toggle('full', !!bag[i]);
  });
}

// ---------- slides ----------
function setSlide(p, v) { p.value = v; p.obj.position.copy(p.base).addScaledVector(p.axis, v); }

// ---------- picking ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hitAt(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObject(box, true)[0];
  return h ? { part: h.object.userData.part || null, point: h.point } : null;
}
function toScreen(v) { const p = v.clone().project(camera); return new THREE.Vector2((p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight); }

// ---------- input ----------
const pointers = new Map();
let mode = null, active = null, down = null, twoPrev = null, blockedOnce = false, lastTick = 0;
const vel = { x: 0, y: 0 };
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), tmpQ = new THREE.Quaternion();
function rotateBox(dx, dy) {
  box.quaternion.premultiply(tmpQ.setFromAxisAngle(AY, dx * 0.0085));
  box.quaternion.premultiply(tmpQ.setFromAxisAngle(AX, dy * 0.0085));
}
function twoState() {
  const [a, b] = [...pointers.values()];
  return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
}
let started = false;

canvas.addEventListener('pointerdown', (e) => {
  if (!started || opened) return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) { cancelSingle(); mode = 'two'; twoPrev = twoState(); return; }
  if (pointers.size > 2) return;
  vel.x = vel.y = 0;
  down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 };
  const h = hitAt(e.clientX, e.clientY);
  active = h?.part || null;
  blockedOnce = false;
  if (active?.type === 'slide') mode = 'slide';
  else if (active?.type === 'pick' && active.available()) mode = 'pick-wait';
  else mode = 'rotate';
});

canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (mode === 'two' && pointers.size === 2) {
    const s = twoState();
    const mx = s.cx - twoPrev.cx, my = s.cy - twoPrev.cy;
    rotateBox(mx, my); vel.x = mx; vel.y = my;
    if (twoPrev.d > 10) { zoom = THREE.MathUtils.clamp(zoom * (twoPrev.d / s.d), 0.45, 1.5); fitCamera(); }
    twoPrev = s; return;
  }
  if (!down) return;
  down.moved += Math.hypot(dx, dy);
  if (mode === 'rotate') { rotateBox(dx, dy); vel.x = dx; vel.y = dy; }
  else if (mode === 'slide') dragSlide(active, dx, dy);
  else if (mode === 'pick-wait' && down.moved > 8) { startCarry(e.clientX, e.clientY); mode = 'carry'; }
  else if (mode === 'carry') moveCarry(e.clientX, e.clientY);
});

function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (mode === 'two') { if (pointers.size === 0) mode = null; return; }
  if (!down) return;
  const isTap = down.moved < 8 && performance.now() - down.t < 400;
  if (isTap && active?.onTap) active.onTap();
  if (mode === 'slide') releaseSlide(active);
  if (mode === 'carry') endCarry(e.clientX, e.clientY);
  if (mode !== 'rotate') vel.x = vel.y = 0;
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
  const w0 = box.localToWorld(p.base.clone().addScaledVector(p.axis, p.value));
  const w1 = box.localToWorld(p.base.clone().addScaledVector(p.axis, p.value + 1));
  const dir = toScreen(w1).sub(toScreen(w0));
  const len2 = dir.lengthSq(); if (len2 < 400) return; // axis points at the camera: no useful drag
  const du = (dx * dir.x + dy * dir.y) / len2;
  const max = p.lock && p.lock() ? p.lockMax : p.max;
  let v = THREE.MathUtils.clamp(p.value + du, p.min, max);
  if (p.lock && p.lock() && v >= max && du > 0 && !blockedOnce) { blockedOnce = true; sfx.thunk(); toast('Something inside is blocking it.'); }
  if (Math.abs(v - lastTick) > 0.08) { lastTick = v; sfx.tick(); }
  const wasAtMax = p.value >= p.max - 0.001;
  setSlide(p, v);
  if (!wasAtMax && v >= p.max - 0.001) { sfx.clack(); onSlideOpen(p); }
}
function releaseSlide(p) {
  // snap to the nearest end so parts feel like real detents
  const target = p.value > (p.min + p.max) / 2 && !(p.lock && p.lock()) ? p.max : p.min;
  if (Math.abs(target - p.value) > 0.001) {
    const st = { v: p.value };
    animate(st, 'v', target, 0.15);
    const tw = tweens[tweens.length - 1]; tw.onStep = () => setSlide(p, st.v);
    tw.done = () => { if (target === p.max) { sfx.clack(); onSlideOpen(p); } else sfx.wood(); };
  }
}
function onSlideOpen(p) {
  if (p === strip && !solved.strip) { solved.strip = true; setTimeout(() => toast('There\'s a little brass dial under it.'), 200); }
  if (p === panel && !solved.panel) { solved.panel = true; setTimeout(() => toast('A hidden compartment!'), 200); }
}

// carrying a loose object (the key)
const carryPlane = new THREE.Plane(), carryHit = new THREE.Vector3();
let carryLift = null;
function startCarry(x, y) {
  sfx.pickup();
  scene.attach(keyObj);
  keyObj.scale.set(1, 1, 1);
  const wp = keyObj.getWorldPosition(new THREE.Vector3());
  carryPlane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), wp.add(new THREE.Vector3(0, 0, 0.6)));
  carryLift = true; moveCarry(x, y);
}
function moveCarry(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  if (ray.ray.intersectPlane(carryPlane, carryHit)) keyObj.position.copy(carryHit);
  keyObj.rotation.set(0.3, 0.4, 0.1);
  const nearBag = y > innerHeight - 140 || x < 24 || x > innerWidth - 24 || y < 24;
  document.querySelectorAll('.slot').forEach((s) => s.classList.toggle('glow', nearBag && !s.classList.contains('full')));
}
function endCarry(x, y) {
  document.querySelectorAll('.slot').forEach((s) => s.classList.remove('glow'));
  const out = y > innerHeight - 140 || x < 40 || x > innerWidth - 40 || y < 40;
  if (out) {
    scene.remove(keyObj); keyObj.traverse((o) => (o.userData.part = null));
    bag.push('key'); renderBag(); sfx.bag(); toast('Key added to your bag.');
    parts.splice(parts.indexOf(key), 1);
  } else returnCarry();
}
function returnCarry() {
  box.attach(keyObj); keyObj.position.copy(keyHome.p); keyObj.quaternion.copy(keyHome.q); keyObj.scale.copy(keyHome.s);
  sfx.wood(); toast('Drag it off the screen to keep it.');
}

// dragging from the bag onto the box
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
      const h = hitAt(ev.clientX, ev.clientY);
      if (h?.part?.drop === item && h.part.onDrop()) { bag.splice(i, 1); renderBag(); }
      else if (h) { sfx.wood(); toast('That doesn\'t go there.'); }
    };
    slot.addEventListener('pointermove', move); slot.addEventListener('pointerup', up); slot.addEventListener('pointercancel', up);
  });
});

// ---------- hints ----------
const HINTS = [
  ['The box isn\'t as solid as it looks.', 'One of the wooden strips on the front looks loose.', 'Slide the lower front strip to the right.'],
  ['You uncovered something under the strip.', 'Small brass dials can be turned.', 'Tap the brass dial.'],
  ['Something clicked inside. Look around the box.', 'Check the right-hand side of the box.', 'Slide the right side panel toward the back.'],
  ['Something is hiding behind the panel.', 'That key looks useful.', 'Drag the key off the screen to keep it.'],
  ['Where does a key go?', 'There\'s a keyhole on the front.', 'Drag the key from your bag onto the keyhole.'],
  ['Almost there.', 'A key needs to turn.', 'Tap the key.'],
];
let hintsUsed = 0; const hintLevel = {};
function stage() {
  if (keyInserted) return 5;
  if (bag.includes('key')) return 4;
  if (panel.value > 0.6) return 3;
  if (dialOn) return 2;
  if (strip.value > 0.6) return 1;
  return 0;
}
$('#hintBtn').addEventListener('click', () => {
  const s = stage(); const l = hintLevel[s] ?? 0;
  $('#hintText').textContent = HINTS[s][Math.min(l, 2)];
  hintLevel[s] = l + 1; hintsUsed++;
  $('#hint').classList.remove('hidden');
});
$('#hintClose').addEventListener('click', () => $('#hint').classList.add('hidden'));

// ---------- start / win ----------
let t0 = 0, elapsed = 0;
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
$('#startBtn').addEventListener('click', () => {
  actx().resume?.();
  const el = document.documentElement;
  (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {});
  $('#start').classList.add('hidden'); $('#hud').classList.remove('hidden'); $('#bag').classList.remove('hidden');
  started = true; t0 = performance.now(); sfx.wood();
  setTimeout(() => toast('Open the box.'), 600);
});
function showWin() {
  $('#winStats').innerHTML = `Time ${fmt(elapsed)} · Hints ${hintsUsed}`;
  $('#win').classList.remove('hidden');
}
$('#againBtn').addEventListener('click', () => location.reload());

// ---------- loop ----------
box.rotation.set(0.38, -0.55, 0);
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (started && !opened) { elapsed = (performance.now() - t0) / 1000; $('#timer').textContent = fmt(elapsed); }
  if (!started) box.rotateOnWorldAxis(AY, dt * 0.25);
  // rotation inertia
  if (!mode && (Math.abs(vel.x) > 0.05 || Math.abs(vel.y) > 0.05)) { rotateBox(vel.x, vel.y); vel.x *= 0.9; vel.y *= 0.9; }
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; tw.t = Math.min(1, tw.t + dt / tw.dur);
    tw.obj[tw.prop] = tw.from + (tw.to - tw.from) * tw.ease(tw.t);
    tw.onStep?.();
    if (tw.t >= 1) { tweens.splice(i, 1); tw.done?.(); }
  }
  if (gem.visible) gem.rotation.y += dt * 1.2;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); fitCamera();
  renderer.setSize(innerWidth, innerHeight);
});
// stop iOS pinch-zoom / double-tap zoom of the page itself
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
// debug hook for automated checks
window.__bb = { strip, panel, key, keyhole, setSlide, stage, get dialOn() { return dialOn; }, openLid, box, camera };
