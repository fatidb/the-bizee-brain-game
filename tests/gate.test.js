// Access gate: a wrong code is refused, the right one opens the game and is remembered.
// Needs the gated server (deploy/nginx.conf.template). Run: BB_URL=http://host:port/ BB_CODE=<code> node tests/gate.test.js
const URL = process.env.BB_URL || 'http://localhost:8782/';
const CODE = process.env.BB_CODE;
if (!CODE) { console.error('Set BB_CODE to the access code'); process.exit(2); }
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  let ok = true; const check = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); ok = ok && c; };
  await p.goto(URL);
  check(await p.isVisible('#code'), 'the gate shows first');
  await p.fill('#code', 'wrong-code'); await p.tap('#go'); await p.waitForTimeout(800);
  check((await p.textContent('#msg')).length > 0 && await p.isVisible('#code'), 'a wrong code is refused');
  await p.fill('#code', CODE.toUpperCase()); await p.tap('#go');
  await p.waitForFunction(() => window.__bb && __bb.ready, null, { timeout: 60000 }).catch(() => {});
  check(await p.evaluate(() => !!(window.__bb && __bb.ready)), 'the right code opens the game (any letter case)');
  await p.goto(URL); await p.waitForTimeout(1500);
  check(await p.isVisible('#modes'), 'the code is remembered on the next visit');
  check(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close(); process.exit(ok ? 0 : 1);
})();
