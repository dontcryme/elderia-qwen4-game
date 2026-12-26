import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html?q=low&noshadow=1', { waitUntil: 'load' });
await page.waitForFunction('window.__DBG && window.__DBG.rider', { timeout: 90000 });
await page.mouse.click(320, 180);
await new Promise(r => setTimeout(r, 3000));
const dump = await page.evaluate(`(() => {
  const D = window.__DBG;
  const cape = D.scene.getObjectByName('rider_cape');
  const pos = cape.geometry.attributes.position.array;
  const p0 = [pos[0], pos[1], pos[2]].map(x=>+x.toFixed(3));
  const hasFn = typeof window.__capeStep === 'function';
  let err = null;
  try { window.__capeStep(1/60); } catch(e){ err = String(e).slice(0,200); }
  const p1 = [pos[0], pos[1], pos[2]].map(x=>+x.toFixed(3));
  return { camMode: D.camMode, hasFn, err, before: p0, after: p1,
           riderY: +D.rider.pos.y.toFixed(2) };
})()`);
console.log(JSON.stringify(dump));
await browser.close();
