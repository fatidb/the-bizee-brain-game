// Run: python3 -m http.server 8099 (repo root), then node tests/<file>. BB_URL overrides the address, BB_OUT the screenshot folder.
const URL = process.env.BB_URL || 'http://localhost:8099/';
const OUT = (process.env.BB_OUT || require('os').tmpdir()) + '/';
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await b.newContext({...devices['iPhone 13'], deviceScaleFactor:1, hasTouch:false, isMobile:false})).newPage();
  const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(()=>window.__bb && __bb.ready, null, {timeout:60000});
  const D=OUT+'';
  await p.screenshot({path:D+'m0.png'});
  await p.click('.mode[data-mode=master]'); await p.waitForTimeout(2500);
  const at = (expr) => p.evaluate((expr)=>{ const o = eval(expr); const V=__bb.box.position.constructor; const v=o.getWorldPosition(new V()).project(__bb.camera); return {x:(v.x+1)/2*innerWidth, y:(1-v.y)/2*innerHeight}; }, expr);
  const drag = async (a, dx, dy, n=15) => { await p.mouse.move(a.x,a.y); await p.mouse.down(); for(let i=1;i<=n;i++) await p.mouse.move(a.x+dx*i/n, a.y+dy*i/n); await p.mouse.up(); await p.waitForTimeout(350); };
  const view = async (x,y) => { await p.evaluate(([x,y])=>{__bb.setView(x,y);}, [x,y]); await p.waitForTimeout(400); };
  const st = () => p.evaluate(()=>({stage:__bb.stage(), dials:__bb.dials, code:__bb.code, dialOn:__bb.dialOn, panel:__bb.panel.value}));
  console.log('hint button hidden', await p.isHidden('#hintBtn'));
  await view(0.3,-0.3);
  await drag(await at('__bb.strip.obj'), 140, 0);
  const code = await p.evaluate(()=>__bb.code);
  for (let i=0;i<3;i++) for (let k=1;k<code[i];k++) { await p.mouse.click(...Object.values(await at(`__bb.dialObjs[${i}]`))); await p.waitForTimeout(300); }
  console.log('after dials', await st());
  // underside view
  await view(-1.9, 0.2); await p.screenshot({path:D+'m1.png'});
  await view(0.3,-1.1);
  const pa = await at('__bb.panel.obj'); await drag(pa, 120, 0); if ((await st()).panel < 0.5) await drag(await at('__bb.panel.obj'), -120, 0);
  console.log('after panel', await st());
  const k = await at('__bb.key.obj'); await drag(k, 195-k.x, 610-k.y, 20); console.log('after key', await st());
  const slot = await p.locator('.slot').first().boundingBox();
  const dropTo = async (t) => { await p.mouse.move(slot.x+29, slot.y+29); await p.mouse.down(); for(let i=1;i<=12;i++) await p.mouse.move(slot.x+29+(t.x-slot.x-29)*i/12, slot.y+29+(t.y-slot.y-29)*i/12); await p.mouse.up(); await p.waitForTimeout(400); };
  console.log("lock", await p.evaluate(()=>({rotY: __bb.keyhole.obj.rotation.y, locks: __bb.box.children.filter(c=>c.userData.part && c.userData.part.drop==="key").map(c=>[c.userData.part.real, c.rotation.y, c.position.z])})));
  // try the front (fake in master)
  await view(0.32,-0.5); await dropTo(await at('__bb.keyhole.obj.parent.children.find(c=>c.userData.part && c.userData.part.drop==="key" && !c.userData.part.real)'));
  console.log('front drop toast:', await p.textContent('#toast'), await st());
  // back (real)
  await view(0.32, Math.PI-0.5); const bk = await at('__bb.keyhole.obj'); await dropTo(bk);
  console.log('back drop:', await p.textContent('#toast'), await st());
  await p.screenshot({path:D+'m2.png'});
  await p.mouse.click(bk.x, bk.y); await p.waitForTimeout(4500);
  console.log('winVideo', await p.isVisible('#winVideo'));
  await p.screenshot({path:D+'m3.png'});
  console.log('errors', errs); await b.close();
})();
