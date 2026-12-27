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

// 1) 케이프 bbox → 스크린 projecting
const proj = await page.evaluate(`(() => {
  const D = window.__DBG;
  const m = D.scene.getObjectByName('rider_cape');
  m.geometry.computeBoundingBox();
  const bb = m.geometry.boundingBox;
  const corners = [];
  for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]){
    const v = new m.position.constructor(x,y,z); v.project(D.camera);
    corners.push([+((v.x*0.5+0.5)*800).toFixed(0), +((-v.y*0.5+0.5)*450).toFixed(0), +v.z.toFixed(2)]);
  }
  return { box: {min: bb.min.toArray().map(v=>+v.toFixed(2)), max: bb.max.toArray().map(v=>+v.toFixed(2))},
           screen: corners, camPos: D.camera.position.toArray().map(v=>+v.toFixed(1)) };
})()`);
console.log('PROJ:', JSON.stringify(proj));

// 2) 지오메트리를 알려진 위치의 박스로 교체 → 렌더되는지
await page.evaluate(`(() => {
  const D = window.__DBG;
  const m = D.scene.getObjectByName('rider_cape');
  const THREE = D.THREE;
  const box = new THREE.BoxGeometry(1.2, 1.2, 0.05);
  box.translate(D.rider.pos.x, D.rider.pos.y + 1.2, D.rider.pos.z + 0.6);
  m.geometry = box;
  const mat = m.material; mat.colorNode = null; mat.color.set(0xFF0000); mat.needsUpdate = true;
})()`).catch(async e => {
  // D.THREE 없으면 전역 확인
  console.log('box-swap via __DBG.THREE failed:', String(e).slice(0,80));
});
await page.waitForFunction('(window.__fc||0) >= 13', { timeout: 120000, polling: 300 });
await page.screenshot({ path: 'shots/cape_test_box.png' });
console.log('box test shot done');
await browser.close();
