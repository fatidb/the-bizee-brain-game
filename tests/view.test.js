// Free rotation and the triple-tap face / start view.
// Run: python3 -m http.server 8099 (repo root), then node tests/view.test.js. BB_URL overrides the address.
const URL = process.env.BB_URL || 'http://localhost:8099/';
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, hasTouch: false, isMobile: false });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.__bb && __bb.ready, null, { timeout: 60000 });
  await p.click('.mode[data-mode=apprentice]'); await p.waitForTimeout(800);
  const v = () => p.evaluate(() => {
    const q = __bb.view.tq, m = new __bb.camera.matrix.constructor().makeRotationFromQuaternion(q).elements;
    const square = [0, 4, 8].every((i) => Math.max(Math.abs(m[i]), Math.abs(m[i + 1]), Math.abs(m[i + 2])) > 0.999);
    return { q: [q.x, q.y, q.z, q.w].map((n) => +n.toFixed(3)), square, toast: document.querySelector('#toast').textContent };
  });
  let ok = true; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); ok = ok && c; };
  const start = await v();
  // swipes on empty space turn the chest freely, on every axis
  for (const [dx, dy] of [[150, 120], [-220, -60], [90, 300]]) {
    await p.mouse.move(40, 160); await p.mouse.down();
    for (let i = 1; i <= 20; i++) { await p.mouse.move(40 + dx * i / 20, 160 + dy * i / 20); await p.waitForTimeout(8); }
    await p.mouse.up(); await p.waitForTimeout(900);
  }
  let s = await v(); console.log(s);
  check(s.q.some((n, i) => Math.abs(n - start.q[i]) > 0.1), 'swipes turn the chest');
  const tri = async () => { for (let i = 0; i < 3; i++) { await p.mouse.click(30, 140); await p.waitForTimeout(120); } await p.waitForTimeout(900); return v(); };
  s = await tri(); console.log(s); check(s.toast === 'Face view' && s.square, 'triple tap: a side faces you squarely');
  s = await tri(); console.log(s); check(s.toast === 'Start view' && !s.square, 'triple tap again: back to the start view');
  // two quick taps must not change anything
  const before = await v(); for (let i = 0; i < 2; i++) { await p.mouse.click(30, 140); await p.waitForTimeout(120); }
  await p.waitForTimeout(500); const after = await v(); check(JSON.stringify(after.q) === JSON.stringify(before.q), 'a double tap does nothing');
  check(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); process.exit(ok ? 0 : 1);
})();
