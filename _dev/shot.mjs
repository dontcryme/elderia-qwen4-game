// Headless screenshot + console-error harness for fantasy-realm index.html
// Usage: node shot.mjs [outPrefix] [camsCsv] [extraArgsJson]
import { chromium } from 'playwright-core';

const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const BASE = process.env.BASE || 'http://localhost:8321';
const outPrefix = process.argv[2] || 'shot';
const cams = (process.argv[3] || '0,1,2').split(',');
const mode = process.argv[4] || 'fallback'; // 'fallback' = software WebGL2, 'webgpu' = try swiftshader WebGPU

const args = ['--no-sandbox', '--disable-gpu', '--enable-unsafe-swiftshader', '--window-size=1280,720', '--hide-scrollbars'];
if (mode === 'webgpu') {
  args.length = 0;
  args.push('--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader',
    '--enable-features=Vulkan', '--use-angle=swiftshader', '--window-size=1280,720', '--hide-scrollbars');
}

const browser = await chromium.launch({ executablePath: EXE, headless: true, args });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.setDefaultTimeout(240000);
const issues = [];
page.on('console', m => {
  const t = m.type();
  if (t === 'error') issues.push('[console.error] ' + m.text().slice(0, 300));
  else if (t === 'warning') issues.push('[warn] ' + m.text().slice(0, 200));
});
page.on('pageerror', e => issues.push('[pageerror] ' + String(e.message).slice(0, 300)));

for (const cam of cams) {
  const url = `${BASE}/index.html?cam=${cam.trim()}${process.env.QS || ''}`;
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction('window.__READY === true', { timeout: 180000 });
    await page.waitForTimeout(parseInt(process.env.SETTLE_MS || '6000', 10)); // let frames render
    const info = await page.evaluate(() => ({
      backend: window.__BACKEND || null,
      fps: window.__FPS ?? null,
      draws: window.__DRAWS ?? null,
      tris: window.__TRIS ?? null,
      errors: (window.__ERRORS || []).slice(0, 6),
    }));
    const f = `_dev/shots/${outPrefix}_cam${cam.trim()}.png`;
    await page.screenshot({ path: f });
    console.log(JSON.stringify({ cam: cam.trim(), file: f, ...info }));
  } catch (e) {
    issues.push(`[nav/cam=${cam}] ${String(e.message).slice(0, 200)}`);
    try { await page.screenshot({ path: `_dev/shots/${outPrefix}_cam${cam.trim()}_FAIL.png` }); } catch {}
  }
}
console.log('ISSUES(' + issues.length + '):');
for (const i of issues.slice(0, 25)) console.log('  ' + i);
await browser.close();