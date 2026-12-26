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

// 1) 속성 스캔: NaN/0 개수
const scan = await page.evaluate(`(() => {
  const D = window.__DBG;
  const m = D.scene.getObjectByName('rider_cape');
  const g = m.geometry;
  const out = { attrs: {} };
  for (const name of Object.keys(g.attributes)){
    const a = g.attributes[name].array;
    let nan = 0, zero = 0;
    for (let i = 0; i < a.length; i++){
      if (Number.isNaN(a[i])) nan++;
      else if (a[i] === 0) zero++;
    }
    out.attrs[name] = { count: g.attributes[name].count, nan, zero, len: a.length };
  }
  out.index = g.index ? { count: g.index.count, type: g.index.array.constructor.name } : null;
  out.drawRange = g.drawRange;
  out.groups = g.groups.length;
  out.morph = g.morphAttributes ? Object.keys(g.morphAttributes).length : 0;
  return out;
})()`);
console.log('SCAN:', JSON.stringify(scan));

// 2) normal을 상수 (0,0,1)로 교체 → 렌더되는지
await page.evaluate(`(() => {
  const D = window.__DBG;
  const m = D.scene.getObjectByName('rider_cape');
  const nrm = m.geometry.attributes.normal;
  const a = nrm.array;
  for (let i = 0; i < a.length; i += 3){ a[i] = 0; a[i+1] = 0; a[i+2] = 1; }
  nrm.needsUpdate = true;
  const mat = m.material; mat.colorNode = null; if (mat.color) mat.color.set(0xFF00FF); mat.needsUpdate = true;
  // 시뮬 정지: __capeStep 무력화 (syncGeometry가 normal을 덮어쓰므로)
  window.__capeStep = () => {};
})()`);
await page.waitForFunction('(window.__fc||0) >= 13', { timeout: 120000, polling: 300 });
await page.screenshot({ path: 'shots/cape_test_constnormal.png' });
console.log('done');
await browser.close();
