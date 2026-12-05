// Every game draws a new chest: checks that layouts and codes change between games, and that ?seed= replays one.
// Run: python3 -m http.server 8099 (repo root), then node tests/random.test.js
const URL = process.env.BB_URL || 'http://localhost:8099/';
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage();
  const draw = async (q, mode) => {
    await p.goto(URL + q, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__bb && __bb.ready, null, { timeout: 90000 });
    await p.click(`.mode[data-mode=${mode}]`); await p.waitForTimeout(500);
    return p.evaluate(() => JSON.stringify({ L: __bb.LAYOUT, code: __bb.code, levers: __bb.diff.levers, stars: __bb.diff.stars, rings: __bb.rings.map((r) => r.k) }));
  };
  let ok = true;
  for (const mode of ['apprentice', 'craftsman', 'master']) {
    const a = await draw('?seed=7', mode), a2 = await draw('?seed=7', mode);
    if (a !== a2) { ok = false; console.log('FAIL', mode, 'same seed gave two chests', a, a2); }
    const seen = new Set(); for (let s = 1; s <= 6; s++) seen.add(await draw('?seed=' + s * 101, mode));
    if (seen.size < 4) { ok = false; console.log('FAIL', mode, 'only', seen.size, 'different chests in 6 games'); }
    console.log(ok ? 'ok  ' : 'FAIL', mode, seen.size, 'different chests in 6 games; seed 7:', a);
  }
  await b.close(); process.exit(ok ? 0 : 1);
})();
