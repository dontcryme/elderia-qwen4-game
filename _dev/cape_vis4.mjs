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

// 카메라를 world origin 근처로 — 로컬 상태(초기) 천이 GPU에 남아 있으면 여기서 보여야 함
await page.evaluate(`(() => {
  const D = window.__DBG;
  D.camMode = 'test';   // 카메라 루프 정지
  D.camera.position.set(0.5, 0.3, 2.2);
  D.camera.lookAt(0, -0.5, 0);
})()`);
await page.waitForFunction('(window.__fc||0) >= 13', { timeout: 120000, polling: 300 });
await page.screenshot({ path: 'shots/cape_test_origin.png' });
console.log('origin view done');
await browser.close();
