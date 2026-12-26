// 주행 진단: 실제 키 입력 10초 — 매초 speed/pos/heading/keys.KeyW/지형 로그
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html', { waitUntil: 'load' });
await page.waitForFunction('window.__DBG && window.__DBG.rider', { timeout: 90000 });
await page.mouse.click(480, 270);
await new Promise(r => setTimeout(r, 1500));

const snap = () => page.evaluate(`(() => { const D = window.__DBG;
  return { sp: +D.rider.speed.toFixed(2),
           p: D.rider.pos.toArray().map(x=>+x.toFixed(2)),
           hd: +D.rider.heading.toFixed(2),
           kW: !!D.keys.KeyW, camMode: D.camMode,
           paused: !!(window.__UI && window.__UI.paused),
           fc: window.__fc || 0 }; })()`);
await page.evaluate(`window.__fc = 0; (function tick(){ window.__fc++; requestAnimationFrame(tick); })();`);
const terr = () => page.evaluate(`(() => { const D = window.__DBG;
  return D.terrain(D.rider.pos.x, D.rider.pos.z, D.rider.heading); })()`);

console.log('BEFORE W:', JSON.stringify(await snap()), JSON.stringify(await terr()));
await page.keyboard.down('KeyW');
for (let s = 1; s <= 10; s++){
  await new Promise(r => setTimeout(r, 1000));
  console.log(`t=${s}s`, JSON.stringify(await snap()), JSON.stringify(await terr()));
}
await page.keyboard.up('KeyW');

// 합성 DOM 이벤트 비교 (같은 핸들러 경유)
await page.evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }))`);
await new Promise(r => setTimeout(r, 3000));
console.log('SYNTHETIC-EVENT 3s:', JSON.stringify(await snap()));
await browser.close();