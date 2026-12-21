// 디버그 프로브: 클릭 출발 후 camera/rider/bikeRoot 상태 덤프
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
const page = await ctx.newPage();
page.setDefaultTimeout(600000);
page.on('pageerror', e => console.log('[pageerror]', e.message.slice(0,200)));
await page.goto('http://localhost:8321/index.html?q=low', { waitUntil: 'domcontentloaded' });
await page.waitForFunction('window.__READY === true', { timeout: 600000 });
console.log('READY');
console.log('before click:', JSON.stringify(await page.evaluate('window.__DBG.info()')));
await page.mouse.click(320, 180);
for (let k = 0; k < 5; k++){
  await new Promise(r => setTimeout(r, 5000));
  console.log(`t+${(k+1)*5}s:`, JSON.stringify(await page.evaluate('window.__DBG.info()')));
}
await browser.close();