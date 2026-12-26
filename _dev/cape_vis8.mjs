import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
// WebGPU 어댑터 시도: --use-gl/--use-angle 제거, swiftshader만
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
const page = await (await browser.newContext({ viewport: { width: 800, height: 450 } })).newPage();
page.setDefaultTimeout(120000);
const logs = [];
page.on('console', m => { if (m.type() === 'error' || /adapter|webgpu/i.test(m.text())) logs.push(m.type()+': '+m.text().slice(0,120)); });
await page.goto('http://localhost:8321/index.html?q=low&noshadow=1&turbosim=4', { waitUntil: 'load' });
await page.waitForFunction('window.__DBG && window.__DBG.rider', { timeout: 90000 });
console.log('BACKEND:', await page.evaluate('window.__BACKEND'));
console.log('LOGS:', logs.slice(0,4).join(' | ') || 'clean');
await browser.close();
