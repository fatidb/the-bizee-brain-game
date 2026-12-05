// Run: python3 -m http.server 8099 (repo root), then node tests/<file>. BB_URL overrides the address, BB_OUT the screenshot folder.
const URL = process.env.BB_URL || 'http://localhost:8099/';
const OUT = (process.env.BB_OUT || require('os').tmpdir()) + '/';
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--host-resolver-rules=MAP bizee.test 127.0.0.1', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  p.on('console', m => console.log('console', m.type(), m.text()));
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  p.on('requestfailed', r => console.log('REQFAIL', r.url(), r.failure()?.errorText));
  await p.goto(URL.replace('localhost','bizee.test'));
  console.log('secure?', await p.evaluate(() => isSecureContext));
  await p.waitForTimeout(8000);
  console.log('modes class', await p.evaluate(() => document.getElementById('modes').className));
  await p.tap('.mode[data-mode=apprentice]').catch(e => console.log('tap err', e.message));
  await p.waitForTimeout(2000);
  console.log('start hidden?', await p.evaluate(() => document.getElementById('start').className));
  await p.screenshot({ path: OUT+'insecure.png' });
  await b.close();
})();
