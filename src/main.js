// Bizzee Brain — Puzzle 01: The Clockmaker's Chest
// Real 3D assets (Higgsfield → Meshy GLB) + code-built mechanisms placed on the model's real surface.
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
renderer.toneMappingExposure = 1.0;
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
const LOOK = new V3(0, 0.55, 0);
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
scene.add(new THREE.HemisphereLight(0xffe2c0, 0x2a0a08, 0.55));
const lamp = new THREE.SpotLight(0xffd6a0, 330, 40, 0.5, 0.65, 1.7);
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
const texLoader = new THREE.TextureLoader();
function woodMap(url, rep = 1) {
  const t = texLoader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; return t;
}
const M = {
  maple: new THREE.MeshPhysicalMaterial({ map: woodMap('assets/maple.jpg', 0.6), roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
  walnut: new THREE.MeshPhysicalMaterial({ map: woodMap('assets/walnut.jpg', 0.8), roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc89b45, metalness: 1, roughness: 0.34 }),
  brassDark: new THREE.MeshStandardMaterial({ color: 0x7a5a24, metalness: 1, roughness: 0.45 }),
  hole: new THREE.MeshStandardMaterial({ color: 0x050302, roughness: 1 }),
  velvet: new THREE.MeshStandardMaterial({ color: 0x0c3a24, roughness: 1 }),
};
const proxyMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function mk(geo, mat, x, y, z, parent) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function hitProxy(w, h, d, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(B(w, h, d), proxyMat); m.position.set(x, y, z); return m; }
function prepModel(root) {
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true;
      if (o.material.map) o.material.map.anisotropy = 8;
      o.material.envMapIntensity = 1.0;
    }
  });
  return root;
}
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
const ICONS = { key: '<img src="assets/key_icon.png" alt="">' };
const bag = [];
function renderBag() {
  document.querySelectorAll('.slot').forEach((s, i) => { s.innerHTML = bag[i] ? ICONS[bag[i]] : ''; s.classList.toggle('full', !!bag[i]); });
}

// ---------- difficulty ----------
const r4 = () => 2 + Math.floor(Math.random() * 3); // 2..4 (the dials start on 1)
const DIFFS = {
  apprentice: { dials: 1, code: [], realLockBehind: false, hints: Infinity, video: 'assets/video/win.mp4' },
  craftsman: { dials: 1, code: [r4()], realLockBehind: false, hints: 3, video: 'assets/video/win.mp4' },
  master: { dials: 3, code: [1 + Math.floor(Math.random() * 4), r4(), 1 + Math.floor(Math.random() * 4)], realLockBehind: true, hints: 0, video: 'assets/video/win_master.mp4' },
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

let strip, panel, key, keyhole, lidPivot, gem, gemLight, glow, keyObj, keyHome, keyHolder;
const dials = [];
let dialOn = false, keyInserted = false, keyTurned = false, opened = false;
const solved = { strip: false, panel: false };

// ---------- build the chest from the loaded models ----------
function build({ base, lid, keyGltf }) {
  // BASE — width 3 units
  const baseG = normalise(prepModel(base), 'x', 3);
  box.add(baseG); box.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(baseG);
  const yMin = bb.min.y, yMax = bb.max.y, H = yMax - yMin, zMax = bb.max.z, zMin = bb.min.z, xMax = bb.max.x;
  catcher.position.y = yMin - 0.62;

  const rc = new THREE.Raycaster();
  const cast = (o, d) => { rc.set(o, d); const h = rc.intersectObject(baseG, true)[0]; return h ? h.point : null; };
  const frontZ = (x, y) => cast(new V3(x, y, 20), new V3(0, 0, -1))?.z ?? zMax;
  const rightX = (y, z) => cast(new V3(20, y, z), new V3(-1, 0, 0))?.x ?? xMax;
  const maxOver = (f, a0, a1, b0, b1) => { let m = -Infinity; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 3; j++) m = Math.max(m, f(a0 + (a1 - a0) * i / 6, b0 + (b1 - b0) * j / 3)); return m; };
  const floorY = cast(new V3(0, 20, 0), new V3(0, -1, 0))?.y ?? yMin + 0.2;

  // 1) lower front strip with its groove
  const sy = yMin + H * 0.36, sw = 1.1, sh = 0.2;
  const sx0 = -0.62;
  const dialX = sx0 - sw / 2 + 0.2;
  const dialZ = frontZ(dialX, sy);
  const stripZ = Math.max(maxOver((x, y) => frontZ(x, y), -1.3, 1.3, sy - sh / 2, sy + sh / 2), dialZ + 0.03) + 0.03;
  const rail = mk(B(2.7, 0.03, 0.012), M.brassDark, 0, sy + sh / 2 + 0.012, stripZ - 0.02, box);
  mk(B(2.7, 0.03, 0.012), M.brassDark, 0, sy - sh / 2 - 0.012, stripZ - 0.02, box);
  mk(B(2.66, sh - 0.02, 0.01), M.hole, 0, sy, stripZ - 0.035, box).castShadow = false; // shadow gap behind the strip
  const stripObj = mk(B(sw, sh, 0.05), M.maple, sx0, sy, stripZ, box);
  mk(B(0.03, sh * 0.7, 0.01), M.brass, sw / 2 - 0.1, 0, 0.028, stripObj).castShadow = false;
  mk(B(0.03, sh * 0.7, 0.01), M.brass, -sw / 2 + 0.1, 0, 0.028, stripObj).castShadow = false;
  strip = part(stripObj, {
    type: 'slide', axis: new V3(1, 0, 0), base: stripObj.position.clone(), min: 0, max: 1.25, value: 0,
    onTap() { wiggle(this); toast(t('strip.loose')); },
  });

  // 2) brass dials hidden under the strip, numbered 1-4 (the pointer starts on 1)
  const numTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 128, 128); g.addColorStop(0, '#8a6626'); g.addColorStop(1, '#5c4116');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#f3d58a'; x.font = 'bold 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('1', 64, 16); x.fillText('2', 112, 64); x.fillText('3', 64, 112); x.fillText('4', 16, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const dialMat = new THREE.MeshStandardMaterial({ map: numTex, metalness: 0.7, roughness: 0.4 });
  for (let i = 0; i < DIFF.dials; i++) {
    const dial = new THREE.Group(); dial.position.set(dialX + i * 0.25, sy, stripZ - 0.03); box.add(dial);
    mk(B(0.2, 0.2, 0.01), dialMat, 0, 0, 0, dial);
    const knob = new THREE.Group(); knob.position.z = 0.01; dial.add(knob);
    const disc = mk(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 32), M.brass, 0, 0, 0, knob); disc.rotation.x = Math.PI / 2;
    mk(B(0.016, 0.06, 0.006), M.hole, 0, 0.025, 0.008, knob); // pointer
    dial.add(hitProxy(0.24, 0.24, 0.02, 0, 0, 0.005));
    const d = { pos: 1, knob, obj: dial };
    dials.push(d);
    part(dial, {
      type: 'tap',
      onTap() {
        if (strip.value < 0.5) return;
        d.pos = (d.pos % 4) + 1;
        animate(knob.rotation, 'z', -(d.pos - 1) * Math.PI / 2, 0.18);
        sfx.metal();
        const was = dialOn;
        dialOn = DIFF.code.length ? dials.every((q, j) => q.pos === DIFF.code[j]) : dials[0].pos !== 1;
        if (dialOn && !was) setTimeout(() => { sfx.gears(); toast(t('gears')); }, 250);
        else if (!dialOn && was) setTimeout(() => sfx.thunk(), 200);
      },
    });
  }

  // 3) right end panel on two brass rails, slides toward the back once the dial is set
  const py = yMin + H * 0.5, ph = H * 0.42, pd = 1.15, pz0 = zMax - 0.22 - pd / 2;
  const faceX = maxOver((z, y) => rightX(y, z), zMin + 0.1, zMax - 0.1, py - ph / 2, py + ph / 2);
  const off = 0.075;
  for (const s of [-1, 1]) mk(B(0.05, 0.035, (zMax - zMin) + 0.5), M.brass, faceX + off / 2, py + s * (ph / 2 + 0.03), -0.25, box);
  const recess = mk(new THREE.PlaneGeometry(0.8, ph * 0.62), M.velvet, faceX + 0.003, py, pz0 + 0.12, box); recess.rotation.y = Math.PI / 2;
  const recessRim = mk(B(0.006, ph * 0.62 + 0.05, 0.85), M.brassDark, faceX + 0.001, py, pz0 + 0.12, box); recessRim.castShadow = false;
  const panelObj = mk(B(0.05, ph, pd), M.walnut, faceX + off + 0.025, py, pz0, box);
  const pull = mk(B(0.02, ph * 0.5, 0.05), M.brass, 0.032, 0, -pd / 2 + 0.12, panelObj); pull.castShadow = false;
  for (const s of [-1, 1]) mk(new THREE.SphereGeometry(0.022, 12, 8), M.brass, 0.03, s * (ph / 2 - 0.06), pd / 2 - 0.06, panelObj);
  panel = part(panelObj, {
    type: 'slide', axis: new V3(0, 0, -1), base: panelObj.position.clone(), min: 0, max: 1.05, value: 0,
    lock: () => !dialOn, lockMax: 0.03,
    onTap() { wiggle(this); toast(dialOn ? t('panel.moves') : t('panel.stuck')); },
  });

  // 4) the key, lying on velvet behind the panel
  const KL = 0.62; // key length in world units
  const makeKey = () => {
    const g = new THREE.Group(); const k = normalise(keyGltf.scene.clone(true), 'x', KL); g.add(k);
    g.add(hitProxy(KL * 1.05, KL * 0.42, 0.18));
    return g;
  };
  keyObj = makeKey();
  keyObj.position.set(faceX + 0.035, py, pz0 + 0.12); keyObj.rotation.y = -Math.PI / 2; keyObj.scale.set(1, 1, 0.55);
  box.add(keyObj);
  keyHome = { p: keyObj.position.clone(), q: keyObj.quaternion.clone(), s: keyObj.scale.clone() };
  key = part(keyObj, {
    type: 'pick', item: 'key', available: () => panel.value > 0.6,
    onTap() { toast(t('key.found')); },
  });

  // 5) keyholes — the engraved escutcheons are part of the model (front, and a mirrored one on the back).
  // Find each by the bump it makes in the panel and cover it with a touch target.
  let ky = yMax - H * 0.3, best = -Infinity;
  for (let y = yMin + H * 0.35; y < yMax - 0.05; y += 0.01) {
    const d = frontZ(0, y) - (frontZ(-0.35, y) + frontZ(0.35, y)) / 2;
    if (d > best) { best = d; ky = y; }
  }
  const backZ = (x, y) => cast(new V3(x, y, -20), new V3(0, 0, 1))?.z ?? zMin;
  let by = ky, bbest = -Infinity;
  for (let y = yMin + H * 0.35; y < yMax - 0.05; y += 0.01) {
    const d = (backZ(-0.35, y) + backZ(0.35, y)) / 2 - backZ(0, y);
    if (d > bbest) { bbest = d; by = y; }
  }
  // the back escutcheon is only painted on the generated texture: in Master, mount a real brass lock over it
  const hasBack = DIFF.realLockBehind;
  if (bbest < 0.01 && hasBack) {
    // find the painted escutcheon: sample the base colour texture along the back centre line and look for brass
    by = ky;
    try {
      let tex = null; baseG.traverse((o) => { if (o.isMesh && o.material.map && !tex) tex = o.material.map; });
      const img = tex.image; const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, 256, 256); const px = cx.getImageData(0, 0, 256, 256).data;
      const brass = (uv) => { const u = Math.floor((uv.x % 1) * 255), v = Math.floor((tex.flipY ? 1 - uv.y % 1 : uv.y % 1) * 255); const i = (v * 256 + u) * 4; return (px[i] + px[i + 1]) / 2 - px[i + 2]; };
      const ys = [];
      for (let y = yMin + H * 0.35; y < yMax - 0.05; y += 0.01) {
        rc.set(new V3(0, y, -20), new V3(0, 0, 1)); const h = rc.intersectObject(baseG, true)[0];
        if (h?.uv && brass(h.uv) > 70) ys.push(y);
      }
      // the longest run of brass samples away from the top trim is the escutcheon
      let run = [], bestRun = [];
      for (const y of ys) { if (run.length && y - run[run.length - 1] > 0.015) run = []; run.push(y); if (run.length > bestRun.length && run.length < 40) bestRun = run.slice(); }
      if (bestRun.length > 5) by = (bestRun[0] + bestRun[bestRun.length - 1]) / 2;
    } catch (e) { console.warn('brass search failed', e); }
  }
  const realIsBack = hasBack;
  const makeLock = (pos, back, real) => {
    const g = new THREE.Group(); g.position.copy(pos); if (back) g.rotation.y = Math.PI; box.add(g);
    g.add(hitProxy(0.55, 0.55, 0.1, 0, 0, 0.03));
    const holder = new THREE.Group(); g.add(holder);
    const p = part(g, {
      type: 'tap', drop: 'key', real, holder,
      onTap() {
        if (!keyInserted || !real) {
          sfx.rattle();
          toast(real || DIFF.realLockBehind ? t('lock.locked') : t('lock.decor'));
          return;
        }
        if (keyTurned) return;
        keyTurned = true; sfx.metal();
        animate(holder.rotation, 'z', -Math.PI / 2, 0.45, () => { sfx.clack(); sfx.gears(); openLid(); });
      },
      onDrop() {
        if (!real) {
          sfx.rattle();
          toast(DIFF.realLockBehind ? t('lock.fake.master') : t('lock.fake'));
          return false;
        }
        keyInserted = true;
        const k = normalise(keyGltf.scene.clone(true), 'x', KL);
        k.rotation.y = Math.PI / 2; k.position.z = KL * 0.5 - KL * 0.3;
        holder.add(k); holder.traverse((o) => (o.userData.part = p));
        holder.position.z = 0.4; animate(holder.position, 'z', 0, 0.35, () => sfx.metal());
        toast(DIFF.realLockBehind ? t('lock.real.master') : t('lock.real'));
        return true;
      },
    });
    return p;
  };
  const front = makeLock(new V3(0, ky, frontZ(0, ky)), false, !realIsBack);
  let backLock = null;
  if (hasBack) {
    const bz = Math.min(backZ(-0.2, by), backZ(0.2, by), backZ(0, by)) - 0.004;
    backLock = makeLock(new V3(0, by, bz), true, true);
    const esc = new THREE.Group(); backLock.obj.add(esc);
    const plateM = mk(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 48), M.brass, 0, 0, 0.01, esc); plateM.rotation.x = Math.PI / 2;
    const ring = mk(new THREE.TorusGeometry(0.15, 0.012, 10, 48), M.brassDark, 0, 0, 0.02, esc);
    const h1 = mk(new THREE.CylinderGeometry(0.032, 0.032, 0.004, 20), M.hole, 0, 0.022, 0.021, esc); h1.rotation.x = Math.PI / 2;
    mk(B(0.026, 0.075, 0.004), M.hole, 0, -0.024, 0.021, esc);
    for (const a of [0, 1, 2, 3]) mk(new THREE.SphereGeometry(0.013, 10, 8), M.brass, Math.cos(a * Math.PI / 2 + Math.PI / 4) * 0.115, Math.sin(a * Math.PI / 2 + Math.PI / 4) * 0.115, 0.02, esc);
    esc.traverse((o) => (o.userData.part = backLock));
    backLock.holder.position.z = 0.02;
  }
  keyhole = realIsBack ? backLock : front;

  // 6) engraved brass plate under the chest — the code for the dials (turn the chest over to read it)
  const bottomY = cast(new V3(0, -20, 0), new V3(0, 1, 0))?.y ?? yMin;
  const pc = document.createElement('canvas'); pc.width = 512; pc.height = 300; const px = pc.getContext('2d');
  const pg = px.createLinearGradient(0, 0, 512, 300); pg.addColorStop(0, '#d9b060'); pg.addColorStop(0.5, '#a97f34'); pg.addColorStop(1, '#c99d4c');
  px.fillStyle = pg; px.fillRect(0, 0, 512, 300);
  px.strokeStyle = '#4a3410'; px.lineWidth = 6; px.strokeRect(14, 14, 484, 272);
  px.fillStyle = '#3a280c'; px.textAlign = 'center';
  px.font = 'italic 30px Georgia, serif'; px.fillText(DIFF.plateTitle, 256, 70);
  px.font = 'bold 86px Georgia, serif'; px.fillText(DIFF.code.length ? DIFF.code.join(' · ') : '✦', 256, 175);
  px.font = 'italic 26px Georgia, serif'; px.fillText(DIFF.plateNote, 256, 245);
  const ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace; ptex.anisotropy = 8;
  const plate = mk(new THREE.PlaneGeometry(1.5, 0.88), new THREE.MeshStandardMaterial({ map: ptex, metalness: 0.85, roughness: 0.35 }), 0, bottomY - 0.004, 0, box);
  plate.rotation.x = Math.PI / 2;

  // LID — hinged at the back top edge
  lidPivot = new THREE.Group(); lidPivot.position.set(0, yMax - 0.02, zMin); box.add(lidPivot);
  let lidG;
  if (lid) {
    lidG = normalise(prepModel(lid), 'x', 3.06);
    const lb = new THREE.Box3().setFromObject(lidG);
    // stretch depth to the base's footprint so it closes properly
    const sz = (zMax - zMin + 0.06) / (lb.max.z - lb.min.z);
    lidG.scale.z *= sz;
    const lb2 = new THREE.Box3().setFromObject(lidG);
    lidG.position.set(0, -lb2.min.y, (zMax - zMin) / 2);
  } else {
    lidG = new THREE.Group();
    mk(B(3.06, 0.32, zMax - zMin + 0.06), M.walnut, 0, 0.16, 0, lidG);
    lidG.position.set(0, 0, (zMax - zMin) / 2);
  }
  lidPivot.add(lidG);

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

function openLid() {
  opened = true; gem.visible = true;
  animate(lidPivot.rotation, 'x', -1.9, 1.6, null, easeOutBack);
  animate(gemLight, 'intensity', 6, 1.8);
  animate(glow.material, 'opacity', 0.85, 1.8);
  animate(gem.position, 'y', gem.position.y + 0.75, 2.2, null, easeInOut);
  setTimeout(() => sfx.chime(), 350);
  // bring the open chest to face the camera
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
  active = hitAt(e.clientX, e.clientY, (q) => !!q.drop, 0.6)?.part || hitAt(e.clientX, e.clientY)?.part || null;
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
  const w0 = box.localToWorld(p.base.clone().addScaledVector(p.axis, p.value));
  const w1 = box.localToWorld(p.base.clone().addScaledVector(p.axis, p.value + 1));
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
  if (p === strip && !solved.strip) { solved.strip = true; setTimeout(() => toast(t('dial.found')), 200); }
  if (p === panel && !solved.panel) { solved.panel = true; setTimeout(() => toast(t('compartment')), 200); }
}

// carrying the key
const carryPlane = new THREE.Plane(), carryHit = new V3();
const edge = (x, y) => y > innerHeight - 140 || x < 40 || x > innerWidth - 40 || y < 40;
function startCarry(x, y) {
  sfx.pickup();
  scene.attach(keyObj); keyObj.scale.set(1.15, 1.15, 1.15);
  const wp = keyObj.getWorldPosition(new V3());
  carryPlane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new V3()).negate(), wp.add(new V3(0, 0, 0.8)));
  moveCarry(x, y);
}
function moveCarry(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  if (ray.ray.intersectPlane(carryPlane, carryHit)) keyObj.position.copy(carryHit);
  keyObj.rotation.set(0.35, 0.25, 0.15);
  const near = edge(x, y);
  document.querySelectorAll('.slot').forEach((s) => s.classList.toggle('glow', near && !s.classList.contains('full')));
}
function endCarry(x, y) {
  document.querySelectorAll('.slot').forEach((s) => s.classList.remove('glow'));
  if (edge(x, y)) {
    scene.remove(keyObj); keyObj.traverse((o) => (o.userData.part = null));
    bag.push('key'); renderBag(); sfx.bag(); toast(t('bag.added'));
    parts.splice(parts.indexOf(key), 1);
  } else returnCarry();
}
function returnCarry() {
  box.attach(keyObj); keyObj.position.copy(keyHome.p); keyObj.quaternion.copy(keyHome.q); keyObj.scale.copy(keyHome.s);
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
function hintFor(s) {
  if (s === 1) return t(DIFF.code.length ? 'hint.1.code' : 'hint.1');
  if (s === 4) return t(DIFF.realLockBehind ? 'hint.4.master' : 'hint.4');
  return t('hint.' + s);
}
function stage() {
  if (keyInserted) return 5;
  if (bag.includes('key')) return 4;
  if (panel.value > 0.6) return 3;
  if (dialOn) return 2;
  if (strip.value > 0.6) return 1;
  return 0;
}
$('#hintBtn').addEventListener('click', () => {
  if (hintsUsed >= DIFF.hints) { $('#hintText').textContent = t('hint.none'); $('#hint').classList.remove('hidden'); return; }
  const s = stage(); const l = hintLevel[s] ?? 0;
  $('#hintText').textContent = hintFor(s)[Math.min(l, 2)];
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
    for (const g of [models.base, models.lid, models.keyGltf?.scene]) if (g) tmp.add(g.clone(true));
    for (const m of Object.values(M)) if (m?.isMaterial) tmp.add(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), m));
    scene.add(tmp);
    const done = () => scene.remove(tmp);
    (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))).then(done, done);
  } catch (e) { console.warn('shader warm-up skipped', e); }
}

// ---------- load ----------
// progress: the manager counts every file (models and their textures); the bar glides toward it
const manager = new THREE.LoadingManager();
const EXPECTED_FILES = 12; // 3 models + 9 textures
// the model files carry most of the weight: follow their bytes (sizes as shipped), then count the textures
const MODEL_BYTES = { 'chest_base.gltf.json': 1205176, 'chest_lid.gltf.json': 868405, 'key.gltf.json': 450850 };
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
Promise.all(['assets/models/chest_base.gltf.json', 'assets/models/chest_lid.gltf.json', 'assets/models/key.gltf.json'].map(loadGLB)).then(([b, l, k]) => {
  if (!b) { loadFailed = true; $('#loadMsg').textContent = t('load.failed'); return; }
  models = { base: b.scene, lid: l?.scene || null, keyGltf: k };
  for (const g of [b.scene, l?.scene, k?.scene]) g?.traverse((o) => { if (o.isMesh && !o.geometry.boundsTree) o.geometry.computeBoundsTree(); });
  warmShaders();
  window.__bb.ready = true;
  const auto = store.get('autostart'); store.set('autostart', null);
  if (auto && DIFFS[auto]) startGame(auto);
});

// ---------- loop ----------
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (started && !opened) { elapsed = (performance.now() - t0) / 1000; $('#timer').textContent = fmt(elapsed); }
  if (!started) view.tq.premultiply(tmpQ.setFromAxisAngle(tmpV.set(0, 1, 0), dt * 0.25));
  const sp = vel.length();
  if (mode !== 'rotate' && mode !== 'two' && sp > 0.02) {
    view.tq.premultiply(tmpQ.setFromAxisAngle(tmpV.copy(vel).divideScalar(sp), sp * dt)).normalize();
    vel.multiplyScalar(Math.exp(-dt * 4.5));
  }
  box.quaternion.slerp(view.tq, 1 - Math.exp(-dt * 22));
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
window.__bb = { hitsAt: (x, y) => { ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObject(box, true).slice(0, 6).map((h) => { const n = []; let o = h.object; while (o && o !== box) { n.push(o.name || o.type); o = o.parent; } return [n.join('<'), +h.distance.toFixed(3), !!h.object.userData.part]; }); }, hitAt: (x, y) => { const h = hitAt(x, y); return h ? (h.part ? (h.part === keyhole ? "keyhole" : h.part.type) : h.object?.name || "mesh") : null; }, get strip() { return strip; }, get panel() { return panel; }, get key() { return key; }, get keyhole() { return keyhole; }, stage: () => stage(), start: (m) => startGame(m), stopSpin: () => { vel.set(0, 0, 0); }, view, goView, viewTap, setView: (x, y) => { box.rotation.set(x, y, 0); goView(box.quaternion); }, get code() { return DIFF.code; }, get dials() { return dials.map((d) => d.pos); }, get dialObjs() { return dials.map((d) => d.obj); }, get dialOn() { return dialOn; }, box, camera };
