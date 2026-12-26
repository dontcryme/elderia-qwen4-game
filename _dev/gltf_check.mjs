// GLTF 에셋 레이어 검증: 로드 감사 + 도로변 스크린샷
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);
const errs = [], gltfLogs = [];
page.on('console', m => {
  const t = m.text();
  if (m.type() === 'error') errs.push(t.slice(0, 160));
  if (t.startsWith('[GLTF]')) gltfLogs.push(t);
});
page.on('pageerror', e => errs.push('[pageerror] ' + e.message.slice(0, 160)));
await page.goto('http://localhost:8321/index.html', { waitUntil: 'load' });
// 부팅 + GLTF 로드 대기 (부트 ~20s + 에셋)
await page.waitForFunction('window.__GLTF && window.__GLTF.loaded + window.__GLTF.failed >= 16', { timeout: 90000 }).catch(() => console.log('gltf wait timeout'));
await new Promise(r => setTimeout(r, 6000));
const audit = await page.evaluate('({loaded: window.__GLTF.loaded, failed: window.__GLTF.failed, total: window.__GLTF.total, audit: window.__GLTF.audit})');
console.log('=== GLTF AUDIT ===');
console.log(JSON.stringify(audit, null, 1));
console.log('=== console [GLTF] ===');
console.log(gltfLogs.join('\n'));
// 라이더 시작 → 도로 위 GLTF 조망
await page.mouse.click(480, 270);
await new Promise(r => setTimeout(r, 2500));
await page.screenshot({ path: 'shots/gltf_1_spawn.png' });
await page.keyboard.down('KeyW');
await new Promise(r => setTimeout(r, 9000));
await page.screenshot({ path: 'shots/gltf_2_ride.png' });
await page.keyboard.up('KeyW');
// 시점 돌리기 (드래그)
await page.mouse.move(480, 270); await page.mouse.down();
for (let i = 0; i < 8; i++){ await page.mouse.move(480 + i*25, 270 - i*4); await new Promise(r => setTimeout(r, 90)); }
await new Promise(r => setTimeout(r, 1200));
await page.screenshot({ path: 'shots/gltf_3_look.png' });
await page.mouse.up();
// 시네마 모드 (V 시네마?) — hint에 V 시네마 있음
await page.keyboard.press('KeyV');
await new Promise(r => setTimeout(r, 5000));
await page.screenshot({ path: 'shots/gltf_4_cinema.png' });
const audit2 = await page.evaluate('({loaded: window.__GLTF.loaded, failed: window.__GLTF.failed})');
console.log('=== FINAL ===', 'loaded', audit2.loaded, 'failed', audit2.failed, '| errors', errs.length);
if (errs.length) console.log(errs.slice(0, 10).join('\n'));
await browser.close();
