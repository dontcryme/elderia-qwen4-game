import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const page = await (await browser.newContext({ viewport: { width: 800, height: 450 } })).newPage();
page.setDefaultTimeout(180000);
await page.goto('http://localhost:8321/index.html?q=low&noshadow=1&turbosim=4', { waitUntil: 'load' });
// __READY 대기 (로딩 오버레이 사라진 뒤 = 클릭 유효)
await page.waitForFunction('window.__READY === true || window.__READY', { timeout: 120000 }).catch(()=>console.log('__READY wait timeout'));
await page.evaluate(`window.__fc=0; (function tick(){ window.__fc++; requestAnimationFrame(tick); })();`);
await page.mouse.click(400, 225);
await page.waitForFunction('(window.__fc||0) >= 10', { timeout: 120000, polling: 300 });
const diag = await page.evaluate(`(() => {
  const D = window.__DBG;
  const m = D.scene.getObjectByName('rider_cape');
  const a = m.geometry.attributes.position.array;
  let mn=1e9,mx=-1e9; for(let i=1;i<a.length;i+=3){mn=Math.min(mn,a[i]);mx=Math.max(mx,a[i]);}
  const mw = m.matrixWorld.elements;
  return {
    camMode: D.camMode,
    posYRange: [+mn.toFixed(1), +mx.toFixed(1)],
    matrixWorld: [mw[12],mw[13],mw[14]].map(v=>+v.toFixed(2)),
    meshPos: m.position.toArray(),
    frustumCulled: m.frustumCulled, visible: m.visible,
    parentType: m.parent ? m.parent.type : null,
    layers: m.layers.mask, camLayers: D.camera.layers.mask,
    matColor: m.material.color.getHexString(), hasColorNode: !!m.material.colorNode,
    riderPos: D.rider.pos.toArray().map(v=>+v.toFixed(1)),
  };
})()`);
console.log('RIDE DIAG:', JSON.stringify(diag, null, 1));
await page.screenshot({ path: 'shots/cape_vis13_ride.png' });
await browser.close();
