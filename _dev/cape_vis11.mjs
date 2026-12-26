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
await page.waitForFunction('(window.__fc||0) >= 8', { timeout: 120000, polling: 300 });

// 상태1: colorNode=null + magenta + flatShading=false
await page.evaluate(`(() => {
  const D = window.__DBG;
  const mat = D.scene.getObjectByName('rider_cape').material;
  mat.colorNode = null; mat.color.set(0x00FF00); mat.flatShading = false; mat.needsUpdate = true;
})()`);
await page.waitForFunction('(window.__fc||0) >= 12', { timeout: 120000, polling: 300 });
await page.screenshot({ path: 'shots/vis11_s1_flatoff.png' });

// 상태2: colorNode=null + magenta + flatShading=true
await page.evaluate(`(() => {
  const D = window.__DBG;
  const mat = D.scene.getObjectByName('rider_cape').material;
  mat.flatShading = true; mat.needsUpdate = true;
})()`);
await page.waitForFunction('(window.__fc||0) >= 16', { timeout: 120000, polling: 300 });
await page.screenshot({ path: 'shots/vis11_s2_flaton.png' });
console.log('done');
await browser.close();
