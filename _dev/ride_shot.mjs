// 라이딩 모드 검증: 클릭 출발 → 주행 → 시네마 → 드래그 시점 스크린샷
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const OUT = process.env.OUT || 'ride';
const QS = process.env.QS || '';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
const page = await ctx.newPage();
page.setDefaultTimeout(600000);
const errs = [];
page.on('console', m => { if (m.type() === 'error') { errs.push(m.text()); console.log('[console.error]', m.text().slice(0,240)); } });
page.on('pageerror', e => { errs.push(e.message); console.log('[pageerror]', e.message.slice(0,240)); });
await page.goto('http://localhost:8321/index.html' + QS, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('window.__READY === true', { timeout: 600000 });
console.log('READY');

// 클릭 → 출발
await page.mouse.click(480, 270);
await new Promise(r => setTimeout(r, 9000));
await page.screenshot({ path: `shots/${OUT}_1_idle.png` });
console.log('shot 1: idle chase');

// W 20초 주행 (저프레임 환경 대응)
await page.keyboard.down('KeyW');
await new Promise(r => setTimeout(r, 20000));
await page.screenshot({ path: `shots/${OUT}_2_ride.png` });
console.log('shot 2: riding');
await page.keyboard.up('KeyW');

// A조향 3초 (코너 + 망토)
await page.keyboard.down('KeyW'); await page.keyboard.down('KeyA');
await new Promise(r => setTimeout(r, 3500));
await page.screenshot({ path: `shots/${OUT}_3_turn.png` });
console.log('shot 3: turning');
await page.keyboard.up('KeyA'); await page.keyboard.up('KeyW');

// 드래그 시점 (좌클릭 채로mousemove)
await page.mouse.move(480, 270);
await page.mouse.down();
for (let i = 0; i < 12; i++){ await page.mouse.move(480 - i*22, 270 - i*4); await new Promise(r => setTimeout(r, 120)); }
await new Promise(r => setTimeout(r, 800));
await page.screenshot({ path: `shots/${OUT}_4_drag.png` });
console.log('shot 4: drag look');
await page.mouse.up();

// 시네마 (V)
await page.keyboard.press('KeyV');
await new Promise(r => setTimeout(r, 6000));
await page.screenshot({ path: `shots/${OUT}_5_cinema.png` });
console.log('shot 5: cinema');

const info = await page.evaluate(`(() => ({
  backend: window.__BACKEND,
  errors: window.__ERRORS.slice(0,5),
  camMode: (typeof camMode !== 'undefined') ? camMode : '?',
  riderPos: (typeof rider !== 'undefined') ? [rider.pos.x.toFixed(1), rider.pos.y.toFixed(1), rider.pos.z.toFixed(1)] : null,
  heading: (typeof rider !== 'undefined') ? rider.heading.toFixed(2) : null,
}))()`);
console.log('INFO:', JSON.stringify(info));
console.log('ERRORS:', errs.length);
await browser.close();