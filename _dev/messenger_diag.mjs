// 부팅 후 DOM/상태 진단
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);
const logs = [];
page.on('console', m => logs.push(`[${m.type()}] ${m.text().slice(0,160)}`));
page.on('pageerror', e => logs.push('[pageerror] ' + e.message.slice(0,160)));
await page.goto('https://messenger.abeto.co/', { waitUntil: 'domcontentloaded' });
await new Promise(r => setTimeout(r, 45000));
const st = await page.evaluate(`(() => {
  const q = s => document.querySelector(s);
  const canvases = document.querySelectorAll('canvas').length;
  const all = document.querySelectorAll('*').length;
  const webglDiv = q('#webgl');
  const app = q('#app');
  const iframes = document.querySelectorAll('iframe').length;
  const offscreen = typeof OffscreenCanvas !== 'undefined';
  return {
    canvases, allElements: all, iframes, offscreen,
    webglDivHTML: webglDiv ? webglDiv.innerHTML.length : -1,
    webglDivChildren: webglDiv ? [...webglDiv.children].map(c => c.tagName + '#' + c.id).slice(0,5) : null,
    appHTML: app ? app.innerHTML.length : -1,
    appChildren: app ? [...app.children].map(c => c.tagName + '#' + c.id + '.' + (c.className||'').toString().slice(0,30)) : null,
    bodyText: document.body.innerText.slice(0, 200),
    loader: !!q('#loader'),
  };
})()`);
console.log(JSON.stringify(st, null, 1));
console.log('--- logs ---');
console.log(logs.join('\n'));
await page.screenshot({ path: 'shots/messenger_diag.png' });
await browser.close();
