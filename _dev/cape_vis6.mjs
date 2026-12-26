import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const page = await (await browser.newContext({ viewport: { width: 800, height: 450 } })).newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html?q=low&noshadow=1&turbosim=4', { waitUntil: 'load' });
await page.waitForFunction('window.__DBG && window.__DBG.rider', { timeout: 90000 });
await page.evaluate(`window.__fc=0; (function tick(){ window.__fc++; requestAnimationFrame(tick); })();`);
await page.evaluate(`(() => { for (const id of ['title','hint','hud','loading','error','bar','step']){ const el=document.getElementById(id); if(el) el.style.display='none'; } })()`);
await page.mouse.click(400, 225);
await page.waitForFunction('(window.__fc||0) >= 10', { timeout: 120000, polling: 300 });
await page.evaluate(`(() => {
  const D = window.__DBG;
  const m = D.scene.getObjectByName('rider_cape');
  let src = null;
  D.scene.traverse(o => { if (o.isMesh && o !== m && !src){ const c = o.geometry.attributes.position.count; if (c > 10 && c < 2000) src = o; } });
  m.geometry = src.geometry.clone();
  m.position.copy(D.rider.pos); m.position.y += 1.2;
  const mat = m.material; mat.colorNode = null; if (mat.color) mat.color.set(0x00FF00); mat.needsUpdate = true;
})()`);
await page.waitForFunction('(window.__fc||0) >= 13', { timeout: 120000, polling: 300 });
// 측면(+2x) + 카메라 방향(+1.5z) — 프레임 내 확실
await page.evaluate(`(() => {
  const D = window.__DBG;
  const m = D.scene.getObjectByName('rider_cape');
  const attr = m.geometry.attributes.position;
  const a = attr.array;
  for (let i = 0; i < a.length; i += 3){ a[i] += 2.0; a[i+2] += 1.5; }
  attr.needsUpdate = true;
})()`);
await page.waitForFunction('(window.__fc||0) >= 16', { timeout: 120000, polling: 300 });
await page.screenshot({ path: 'shots/swap_side_move.png' });
console.log('done');
await browser.close();
