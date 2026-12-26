import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 800, height: 450 } });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);
const logs = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type()+': '+m.text().slice(0,140)); });
page.on('pageerror', e => logs.push('pageerror: '+String(e).slice(0,140)));
await page.goto('http://localhost:8321/index.html?q=low&noshadow=1&turbosim=4', { waitUntil: 'load' });
await page.waitForFunction('window.__DBG && window.__DBG.rider', { timeout: 90000 });
console.log('BACKEND:', await page.evaluate('window.__BACKEND'));
console.log('CONSOLE (load):', logs.length ? logs.slice(0,6).join(' | ') : 'clean');
await page.evaluate(`window.__fc=0; (function tick(){ window.__fc++; requestAnimationFrame(tick); })();`);
await page.evaluate(`(() => { for (const id of ['title','hint','hud','loading','error','bar','step']){ const el=document.getElementById(id); if(el) el.style.display='none'; } })()`);
await page.mouse.click(400, 225);
await page.waitForFunction('(window.__fc||0) >= 12', { timeout: 120000, polling: 300 });
await page.screenshot({ path: 'shots/cape_test_normal.png' });
// 재질 강제: colorNode 제거 + 순홍색
const mat = await page.evaluate(`(() => {
  const D = window.__DBG;
  const m = D.scene.getObjectByName('rider_cape');
  const mat = m.material;
  const info = { visible: m.visible, hasColorNode: !!mat.colorNode, type: mat.type };
  mat.colorNode = null;
  mat.color.set(0xFF0000);
  mat.needsUpdate = true;
  return info;
})()`);
console.log('CAPE MAT:', JSON.stringify(mat));
await page.waitForFunction('(window.__fc||0) >= 15', { timeout: 120000, polling: 300 });
await page.screenshot({ path: 'shots/cape_test_red.png' });
console.log('CONSOLE (after):', logs.length ? logs.slice(0,8).join(' | ') : 'clean');
await browser.close();
