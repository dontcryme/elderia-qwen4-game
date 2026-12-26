import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html?q=low&noshadow=1', { waitUntil: 'load' });
await page.waitForFunction('window.__DBG && window.__DBG.rider', { timeout: 90000 });
const log = await page.evaluate(`(() => {
  const D = window.__DBG;
  const cape = D.scene.getObjectByName('rider_cape');
  const pos = cape.geometry.attributes.position.array;
  window.__capeReset();
  const rows = [];
  const snap = (tag) => {
    const y = (cy) => +pos[cy*9*3+1].toFixed(3);
    rows.push(tag + ': r0=' + y(0) + ' r4=' + y(4) + ' r8=' + y(8) + ' r16=' + y(16));
  };
  snap('reset');
  for (let s = 1; s <= 8; s++){
    window.__capeStep(1/60);
    snap('step' + s);
  }
  return rows;
})()`);
log.forEach(l => console.log(l));
await browser.close();
