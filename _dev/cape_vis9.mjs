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

// computeVertexNormals만 no-op — position은 매 프레임 업데이트 계속
await page.evaluate(`(() => {
  const D = window.__DBG;
  const m = D.scene.getObjectByName('rider_cape');
  m.geometry.computeVertexNormals = () => {};
  const mat = m.material; mat.colorNode = null; if (mat.color) mat.color.set(0xFF00FF); mat.needsUpdate = true;
})()`);
await page.waitForFunction('(window.__fc||0) >= 14', { timeout: 120000, polling: 300 });
await page.screenshot({ path: 'shots/cape_vis9_nonormal.png' });
// 상태 확인: position이 계속 움직이나?
const st = await page.evaluate(`(() => {
  const D = window.__DBG;
  const m = D.scene.getObjectByName('rider_cape');
  const a = m.geometry.attributes.position.array;
  let minY = 1e9, maxY = -1e9;
  for (let i = 1; i < a.length; i += 3){ minY = Math.min(minY, a[i]); maxY = Math.max(maxY, a[i]); }
  return { minY: +minY.toFixed(2), maxY: +maxY.toFixed(2) };
})()`);
console.log('POS RANGE:', JSON.stringify(st), '(라이더 위치 근처면 position 업데이트 동작 중)');
await browser.close();
