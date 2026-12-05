// Solves a whole mode through real touches (drags, taps, bag drops), step by step.
// Run: python3 -m http.server 8099 (repo root), then MODE=apprentice|craftsman|master node tests/playthrough.test.js
// BB_URL overrides the address, BB_OUT the screenshot folder.
const URL = process.env.BB_URL || 'http://localhost:8099/';
const OUT = (process.env.BB_OUT || require('os').tmpdir()) + '/';
const MODE = process.env.MODE || 'apprentice';
const { chromium, devices } = require('playwright');
const floating = require('./floating.js');
const VIEWS = { front: [0.3, -0.3], right: [0.3, -1.25], left: [0.3, 1.25], back: [0.3, Math.PI + 0.35], top: [1.05, -0.2], bottom: [-1.15, -0.2] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, hasTouch: false, isMobile: false });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/GL Driver/.test(m.text())) errs.push(m.text()); });
  await p.goto(URL, { waitUntil: 'networkidle' }); await p.waitForFunction(() => window.__bb && __bb.ready, null, { timeout: 90000 });
  await p.click(`.mode[data-mode=${MODE}]`); await p.waitForTimeout(800);
  const sx = await p.evaluate(() => __bb.LAYOUT.sx); console.log('layout', await p.evaluate(() => JSON.stringify(__bb.LAYOUT)));
  const side = (f) => (f === 'comp' ? (sx > 0 ? 'right' : 'left') : f === 'train' ? (sx > 0 ? 'left' : 'right') : f);
  const view = async (f) => { f = side(f); await p.evaluate(([x, y]) => __bb.setView(x, y), VIEWS[f]); await p.waitForTimeout(700); };
  // screen position of an object (expression evaluated in the page), and of the end of a slide
  const at = (expr) => p.evaluate((expr) => { const o = eval(expr); const V = __bb.box.position.constructor; const v = o.getWorldPosition(new V()).project(__bb.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }, expr);
  // a point on a ring's band, across from its gap
  const ringAt = (r) => p.evaluate((r) => { const R = __bb.rings[r]; const V = __bb.box.position.constructor; const rm = [0.16, 0.24, 0.32][r]; const v = R.m.localToWorld(new V(-rm, 0.028, 0)).project(__bb.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }, r);
  const slideVec = (expr) => p.evaluate((expr) => { const s = eval(expr); const par = s.obj.parent; const sc = (w) => { const v = w.project(__bb.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }; const a = sc(par.localToWorld(s.base.clone().addScaledVector(s.axis, s.value))); const e = sc(par.localToWorld(s.base.clone().addScaledVector(s.axis, s.max))); return { x: e.x - a.x, y: e.y - a.y }; }, expr);
  const drag = async (a, dx, dy, n = 16) => { await p.mouse.move(a.x, a.y); await p.mouse.down(); for (let i = 1; i <= n; i++) await p.mouse.move(a.x + dx * i / n, a.y + dy * i / n); await p.mouse.up(); await p.waitForTimeout(450); };
  const tap = async (a) => { await p.mouse.click(a.x, a.y); await p.waitForTimeout(450); };
  const done = (id) => p.evaluate((id) => __bb.done(id), id);
  const slide = async (expr) => { const a = await at(expr + '.obj'); const v = await slideVec(expr); await drag(a, v.x * 1.15, v.y * 1.15, 20); };
  const pick = async (expr) => { const a = await at(expr + '.obj'); await drag(a, 195 - a.x, 790 - a.y, 22); };
  const drop = async (item, expr) => {
    const i = await p.evaluate((item) => [...document.querySelectorAll('.slot')].findIndex((s) => s.querySelector(item === 'key' ? 'img' : 'svg')), item);
    const s = await p.locator('.slot').nth(i).boundingBox(); const t = await at(expr);
    const sx = s.x + s.width / 2, sy = s.y + s.height / 2;
    await p.mouse.move(sx, sy); await p.mouse.down(); for (let k = 1; k <= 16; k++) await p.mouse.move(sx + (t.x - sx) * k / 16, sy + (t.y - sy) * k / 16); await p.mouse.up(); await p.waitForTimeout(500);
  };
  const tapUntil = async (id, expr, max = 8) => { for (let i = 0; i < max && !(await done(id)); i++) await tap(await at(expr)); };
  const keyFace = MODE === 'master' ? 'back' : 'front';
  const ACT = {
    strip: ['front', () => slide('__bb.strip')],
    cover: ['bottom', () => slide('__bb.P.cover')],
    dial: ['front', () => tapUntil('dial', '__bb.dialObjs[0]')],
    dial0: ['front', () => tapUntil('dial0', '__bb.dialObjs[0]')], dial1: ['front', () => tapUntil('dial1', '__bb.dialObjs[1]')], dial2: ['front', () => tapUntil('dial2', '__bb.dialObjs[2]')],
    panelR: ['comp', () => slide('__bb.panel')],
    gearA: ['comp', () => pick('__bb.P.gearA')],
    latch: ['train', () => tapUntil('latch', '__bb.P.latch.obj', 2)],
    panelL: ['train', () => slide('__bb.P.panelL')],
    peg1: ['train', () => drop('gear', '__bb.P.peg1.obj')], peg2: ['train', () => drop('gear', '__bb.P.peg2.obj')],
    flip: ['train', async () => { await p.evaluate(() => __bb.setView(Math.PI + 0.25, 0)); await p.waitForTimeout(900); }],
    star0: ['back', () => tapUntil('star0', '__bb.stars[__bb.diff.stars[0]].obj', 1)], star1: ['back', () => tapUntil('star1', '__bb.stars[__bb.diff.stars[1]].obj', 1)], star2: ['back', () => tapUntil('star2', '__bb.stars[__bb.diff.stars[2]].obj', 1)], star3: ['back', () => tapUntil('star3', '__bb.stars[__bb.diff.stars[3]].obj', 1)],
    lever0: ['back', () => tapUntil('lever0', '__bb.levers[0].obj', 2)], lever1: ['back', () => tapUntil('lever1', '__bb.levers[1].obj', 2)], lever2: ['back', () => tapUntil('lever2', '__bb.levers[2].obj', 2)],
    crank: ['train', async () => { await tap(await at('__bb.P.crank.obj')); await p.waitForTimeout(2600); }],
    backCover: ['back', () => slide('__bb.P.backCover')],
    drawer: ['front', () => slide('__bb.P.drawer')],
    gearB: ['front', () => pick('__bb.P.gearB')],
    rings: ['top', async () => { for (let r = 0; r < 3; r++) for (let i = 0; i < 8 && (await p.evaluate((r) => __bb.rings[r].k !== 6, r)); i++) await tap(await ringAt(r)); await p.waitForTimeout(1600); }],
    key: [MODE === 'master' ? 'top' : 'front', () => pick('__bb.P.key')],
    shutter: ['back', () => slide('__bb.P.shutter')],
    insert: [keyFace, () => drop('key', '__bb.keyhole.obj')],
    turn: [keyFace, async () => { await tap(await at('__bb.keyhole.obj')); await p.waitForTimeout(3500); }],
  };
  ACT.crankA = ACT.crank; ACT.crankB = ACT.crank;
  const steps = await p.evaluate(() => __bb.steps());
  console.log(MODE, steps.length, 'steps');
  let ok = true;
  const fl0 = await floating(p); if (fl0.length) { console.log('FLOATING at start', fl0); ok = false; }
  for (const id of steps) {
    const [face, fn] = ACT[id];
    await view(face); await fn();
    const d = await done(id);
    console.log((d ? 'ok  ' : 'FAIL') + ' ' + id, await p.evaluate(() => __bb.stepsDone() + '/' + __bb.steps().length), await p.textContent('#toast'));
    const fl = await floating(p); if (fl.length) { console.log('FLOATING after ' + id, fl); ok = false; }
    if (!d) { ok = false; await p.screenshot({ path: OUT + `fail_${MODE}_${id}.png` }); break; }
    if (['strip', 'panelL', 'drawer', 'rings'].includes(id)) await p.screenshot({ path: OUT + `${MODE}_${id}.png` });
  }
  if (ok) {
    await p.waitForTimeout(1500); if (await p.isVisible('#skipVid')) await p.click('#skipVid'); await p.waitForTimeout(500);
    console.log('win', await p.isVisible('#win'), await p.textContent('#winStats'));
  }
  console.log('errors', errs); await b.close();
  process.exit(ok && !errs.length ? 0 : 1);
})();
