import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html?q=low&noshadow=1', { waitUntil: 'load' });
await page.waitForFunction('window.__DBG && window.__DBG.rider', { timeout: 90000 });
await page.mouse.click(320, 180);
await new Promise(r => setTimeout(r, 4000));
const dump = await page.evaluate(`(() => {
  const D = window.__DBG;
  const cape = D.scene.getObjectByName('rider_cape');
  const pos = cape.geometry.attributes.position.array;
  const nx = 9, ny = 17;
  const row = (cy) => { const i = cy*nx*3; return [pos[i], pos[i+1], pos[i+2]].map(x=>+x.toFixed(2)); };
  // 핀 월드 위치 (torsoGroup 행렬)
  const tg = D.scene.getObjectByName('rider_torso_group');
  tg.updateWorldMatrix(true, false);
  const pinW = (lx, ly, lz) => { const v = new tg.position.constructor(lx, ly, lz); v.applyMatrix4(tg.matrixWorld); return v.toArray().map(x=>+x.toFixed(2)); };
  return {
    riderPos: D.rider.pos.toArray().map(x=>+x.toFixed(2)),
    row0: row(0), row8: row(8), row16: row(16),
    pinA: pinW(0.02, 0.48, 0.165), pinB: pinW(0.02, 0.48, -0.165),
    torsoWorld: tg.matrixWorld.elements.slice(12,15).map(x=>+x.toFixed(2)),
  };
})()`);
console.log(JSON.stringify(dump, null, 1));
await browser.close();
