// Run: python3 -m http.server 8099 (repo root), then node tests/<file>. BB_URL overrides the address, BB_OUT the screenshot folder.
const URL = process.env.BB_URL || 'http://localhost:8099/';
const OUT = (process.env.BB_OUT || require('os').tmpdir()) + '/';
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const ctx = await b.newContext({...devices['iPhone 13'], deviceScaleFactor:1, hasTouch:false, isMobile:false});
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push('PAGEERR '+e.message)); p.on('console', m=>{ if(/DROP/.test(m.text())) console.log(m.text()); if(m.type()==='error' && !/GL Driver/.test(m.text())) errs.push(m.text())});
  await p.goto(URL, {waitUntil:'networkidle'}); await p.waitForFunction(()=>window.__bb && __bb.ready, null, {timeout:60000}); await p.waitForTimeout(500); await p.screenshot({path:OUT+'t0.png'});
  const D=OUT+'';
  await p.click('.mode[data-mode=apprentice]'); await p.waitForTimeout(500);
  const at = (expr) => p.evaluate((expr)=>{ const o = eval(expr); const V=__bb.box.position.constructor; const v=o.getWorldPosition(new V()).project(__bb.camera); return {x:(v.x+1)/2*innerWidth, y:(1-v.y)/2*innerHeight}; }, expr);
  const drag = async (a, dx, dy, n=15) => { await p.mouse.move(a.x,a.y); await p.mouse.down(); for(let i=1;i<=n;i++) await p.mouse.move(a.x+dx*i/n, a.y+dy*i/n); await p.mouse.up(); await p.waitForTimeout(350); };
  const tap = async (a) => { await p.mouse.click(a.x,a.y); await p.waitForTimeout(400); };
  const st = () => p.evaluate(()=>({stage:__bb.stage(), strip:__bb.strip.value, panel:__bb.panel.value, dial:__bb.dialOn}));
  // 1 strip
  await drag(await at('__bb.strip.obj'), 140, 0); console.log('after strip', await st());
  // try panel before dial -> should block
  // 2 tap dial (knob is first child of dial group: use strip base minus offset) 
  await tap(await at('__bb.keyhole.obj.parent.children.find(c=>c.type==="Group" && c.position.x<-0.9)'));
  console.log('after dial', await st());
  // 3 rotate box to show right side: drag empty space at top of screen
  await drag({x:200,y:150}, -160, 0, 20); await p.waitForTimeout(600);
  await p.screenshot({path:D+'t3.png'});
  const pa = await at('__bb.panel.obj'); console.log('panel screen', pa);
  // drag panel; axis direction unknown in screen -> try both directions
  await drag(pa, 120, 0); let s = await st(); if (s.panel < 0.5) { await drag(await at('__bb.panel.obj'), -120, 0); s = await st(); }
  console.log('after panel', s);
  await p.screenshot({path:D+'t4.png'});
  // 4 drag key off screen (to bottom bag)
  const k = await at('__bb.key.obj'); console.log('key', k);
  await drag(k, 195-k.x, 610-k.y, 20); console.log('after key', await st());
  await p.screenshot({path:D+'t5.png'});
  // 5 back to a front three-quarter view
  await p.evaluate(()=>{__bb.setView(0.32,-0.5);}); await p.waitForTimeout(400);
  const kh = await at('__bb.keyhole.obj');
  console.log('kh', kh, await p.evaluate(([x,y])=>__bb.hitAt(x,y), [kh.x,kh.y])); await p.screenshot({path:OUT+'t55.png'});
  const slot = await p.locator('.slot').first().boundingBox();
  await p.mouse.move(slot.x+29, slot.y+29); await p.mouse.down(); for(let i=1;i<=15;i++) await p.mouse.move(slot.x+29+(kh.x-slot.x-29)*i/15, slot.y+29+(kh.y-slot.y-29)*i/15); await p.mouse.up(); await p.waitForTimeout(400);
  console.log('after insert', await st());
  await p.screenshot({path:D+'t6.png'});
  await tap(await at('__bb.keyhole.obj')); await p.waitForTimeout(3000);
  await p.screenshot({path:D+'t7.png'});
  await p.waitForTimeout(1500); console.log('winVideo visible', await p.isVisible('#winVideo')); if (await p.isVisible('#skipVid')) await p.click('#skipVid'); await p.waitForTimeout(500); console.log('win visible', await p.isVisible('#win'), await p.textContent('#winStats'), await p.textContent('#nextBtn')); await p.screenshot({path:OUT+'t8.png'});
  console.log('errors', errs); await b.close();
})();
