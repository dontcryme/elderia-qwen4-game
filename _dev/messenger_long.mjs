// messenger 장기 대기: canvas 등장 여부 + DOM/네트워크 상태 덤프 (최대 6분)
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
page.setDefaultTimeout(60000);
const logs = [];
page.on('console', m => logs.push(`[${m.type()}] ${m.text().slice(0,160)}`));
page.on('pageerror', e => logs.push('[pageerror] ' + e.message.slice(0,160)));
await page.goto('https://messenger.abeto.co/', { waitUntil: 'domcontentloaded' });
console.log('navigated, polling up to 6min...');
let found = false;
for (let i = 0; i < 24; i++){
  await new Promise(r => setTimeout(r, 15000));
  const st = await page.evaluate(`(() => {
    const c = document.querySelector('canvas');
    const res = performance.getEntriesByType('resource');
    const pending = res.filter(r => r.responseEnd === 0).length;
    return { canvas: !!c, cw: c ? c.width : 0, ch: c ? c.height : 0, res: res.length, pending,
             loader: !!document.querySelector('#loader') };
  })()`);
  console.log(`t+${(i+1)*15}s:`, JSON.stringify(st));
  if (st.canvas){ found = true; break; }
}
if (found){
  console.log('CANVAS APPEARED');
  await new Promise(r => setTimeout(r, 10000));
  await page.screenshot({ path: 'shots/messenger_long_1.png' });
  // begin 클릭 탐색
  const btn = await page.evaluate(`(() => {
    const els = [...document.querySelectorAll('*')].filter(e =>
      (e.childElementCount === 0) && /begin|start|play|tap/i.test(e.textContent || '') && (e.textContent||'').length < 30);
    if (els[0]){ els[0].click(); return els[0].textContent.trim(); }
    return null;
  })()`);
  console.log('begin clicked:', btn);
  await new Promise(r => setTimeout(r, 12000));
  await page.screenshot({ path: 'shots/messenger_long_2.png' });
  await page.keyboard.down('KeyW');
  await new Promise(r => setTimeout(r, 8000));
  await page.screenshot({ path: 'shots/messenger_long_3.png' });
  await page.keyboard.up('KeyW');
} else {
  console.log('NO CANVAS in 6min — dumping state');
}
const dump = await page.evaluate(`(() => {
  const wd = document.querySelector('#webgl');
  const res = performance.getEntriesByType('resource');
  return {
    webglHTML: wd ? wd.innerHTML.slice(0, 1200) : null,
    pendingRes: res.filter(r => r.responseEnd === 0).map(r => r.name.slice(-60)).slice(0,10),
    lastRes: res.slice(-5).map(r => r.name.split('/').slice(-2).join('/')),
    visState: document.visibilityState, hasFocus: document.hasFocus(),
  };
})()`);
console.log(JSON.stringify(dump, null, 1).slice(0, 2500));
console.log('--- logs ---'); console.log(logs.slice(-15).join('\n'));
await page.screenshot({ path: 'shots/messenger_long_final.png' });
await browser.close();
