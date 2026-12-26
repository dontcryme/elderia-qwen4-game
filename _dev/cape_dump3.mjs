import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const page = await (await browser.newContext({ viewport: { width: 800, height: 450 } })).newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html?q=low&noshadow=1&turbosim=4', { waitUntil: 'load' });
await page.waitForFunction('window.__DBG && window.__DBG.rider', { timeout: 90000 });

// 1) 클릭 지점의 최상위 요소
const topEl = await page.evaluate(`(() => {
  const el = document.elementFromPoint(400, 225);
  const path = [];
  let e = el;
  while (e && path.length < 5){ path.push(e.tagName + (e.id ? '#'+e.id : '') + (e.className && typeof e.className === 'string' ? '.'+e.className.split(' ')[0] : '')); e = e.parentElement; }
  const cs = el ? getComputedStyle(el) : null;
  return { path, pe: cs ? cs.pointerEvents : null, zIndex: cs ? cs.zIndex : null };
})()`);
console.log('TOP ELEMENT:', JSON.stringify(topEl));

// 2) 클릭 → camMode
await page.mouse.click(400, 225);
await new Promise(r => setTimeout(r, 800));
console.log('AFTER CLICK:', await page.evaluate('window.__DBG.camMode'));

// 3) 수동 120스텝 정착 테스트
const settle = await page.evaluate(`(() => {
  window.__capeReset();
  for (let i = 0; i < 120; i++) window.__capeStep(1/60);
  const cape = window.__DBG.scene.getObjectByName('rider_cape');
  cape.geometry.computeBoundingSphere();
  const bs = cape.geometry.boundingSphere;
  const pos = cape.geometry.attributes.position.array;
  let minY = 1e9, maxY = -1e9, nan = 0;
  for (let i = 0; i < pos.length; i += 3){
    if (!isFinite(pos[i])||!isFinite(pos[i+1])||!isFinite(pos[i+2])) nan++;
    minY = Math.min(minY, pos[i+1]); maxY = Math.max(maxY, pos[i+1]);
  }
  const row = (cy) => { const i = cy*9*3; return [pos[i+1]].map(x=>+x.toFixed(2)); };
  return { radius: +bs.radius.toFixed(2), cy: +bs.center.y.toFixed(2),
           ySpan: +(maxY-minY).toFixed(2), nan,
           yRow0: row(0), yRow8: row(8), yRow16: row(16),
           riderY: +window.__DBG.rider.pos.y.toFixed(2) };
})()`);
console.log('SETTLE 120:', JSON.stringify(settle));
await browser.close();
