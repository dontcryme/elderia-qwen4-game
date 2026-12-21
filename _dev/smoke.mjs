// 스모크: READY 대기 → 12초 렌더 → 에러/오프셋/스크린샷
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const QS = process.env.QS || '';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
const page = await ctx.newPage();
page.setDefaultTimeout(600000);
const errs = [];
page.on('console', m => { if (m.type() === 'error' || m.text().startsWith('[ELDERIA]') || m.text().startsWith('[AUDIT]')) { console.log(`[${m.type()}]`, m.text().slice(0, 300)); if (m.type()==='error') errs.push(m.text()); } });
page.on('pageerror', e => { console.log('[pageerror]', e.message.slice(0,300)); errs.push(e.message); });
await page.goto('http://localhost:8321/index.html' + QS, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('window.__READY === true', { timeout: 600000 });
console.log('READY, settling 12s…');
await new Promise(r => setTimeout(r, 12000));
await page.keyboard.press('F2');   // P4-0 드로 콜 감사
await new Promise(r => setTimeout(r, 1500));
const info = await page.evaluate(`(() => {
  const a = window.__AUDIT;
  return { backend: window.__BACKEND, fps: window.__FPS, draws: window.__DRAWS,
           audit: a ? { total: a.total, calls: a.calls } : null,
           errors: window.__ERRORS.slice(0, 5) };
})()`);
console.log('INFO:', JSON.stringify(info));
await page.screenshot({ path: 'shots/smoke.png' });
console.log('ERRORS:', errs.length);
await browser.close();