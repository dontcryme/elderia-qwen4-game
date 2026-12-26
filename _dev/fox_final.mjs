// fox 최종 확인: 라이더 숨긴 채Same 뷰 → 가림 검증
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);
await page.goto('http://localhost:8321/index.html', { waitUntil: 'load' });
await page.waitForFunction('window.__GLTF && window.__GLTF.loaded >= 15', { timeout: 90000 });
await page.evaluate(`(() => { for (const id of ['title','hint','hud','loading','error']){ const el = document.getElementById(id); if (el) el.style.display='none'; } })()`);
await page.mouse.click(480, 270);
await new Promise(r => setTimeout(r, 2000));
await page.evaluate(`(() => { const D = window.__DBG;
  D.rider.pos.set(2.5, D.rider.pos.y, -26); D.rider.heading = 2.68; D.rider.speed = 0;
  D.bikeRoot.visible = false;
  const cape = D.scene.getObjectByName('rider_cape'); if (cape) cape.visible = false;
})()`);
await new Promise(r => setTimeout(r, 4000));
await page.screenshot({ path: 'shots/fox_norider.png' });
// 라이더 복원 + wide shot (fox 지역 전체)
await page.evaluate(`window.__DBG.bikeRoot.visible = true`);
console.log('fox_norider.png done');
await browser.close();
