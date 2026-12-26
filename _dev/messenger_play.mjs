// messenger.abeto.co 라이브 관찰: 콘솔 캡처 + begin 클릭 + 플레이 스크린샷
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
page.setDefaultTimeout(300000);
const logs = [];
page.on('console', m => { const t = m.text(); logs.push(`[${m.type()}] ${t.slice(0,200)}`); if (m.type()==='error') console.log('[console.error]', t.slice(0,200)); });
page.on('pageerror', e => { logs.push('[pageerror] ' + e.message.slice(0,200)); console.log('[pageerror]', e.message.slice(0,200)); });
await page.goto('https://messenger.abeto.co/', { waitUntil: 'domcontentloaded' });
console.log('navigated');

// canvas 등장 대기 (최대 150초)
let hasCanvas = false;
try {
  await page.waitForFunction('!!document.querySelector("canvas")', { timeout: 150000 });
  hasCanvas = true;
} catch (e) { console.log('NO CANVAS after 150s'); }
console.log('canvas:', hasCanvas);
await page.screenshot({ path: 'shots/messenger_1_loaded.png' });

// begin/start 버튼 탐색 (텍스트 기반)
const btnInfo = await page.evaluate(`(() => {
  const els = [...document.querySelectorAll('button, [role=button], div, span')]
    .filter(e => /begin|start|play|tap|click|시작/i.test(e.textContent || '') && (e.textContent||'').length < 30);
  return els.slice(0,5).map(e => ({tag: e.tagName, text: (e.textContent||'').trim().slice(0,30), cls: (e.className||'').toString().slice(0,40)}));
})()`);
console.log('begin candidates:', JSON.stringify(btnInfo));
if (btnInfo.length){
  await page.evaluate(`(() => {
    const els = [...document.querySelectorAll('button, [role=button], div, span')]
      .filter(e => /begin|start|play|tap|click|시작/i.test(e.textContent || '') && (e.textContent||'').length < 30);
    if (els[0]) els[0].click();
  })()`);
  console.log('clicked begin');
} else {
  await page.mouse.click(640, 360);
  console.log('clicked center');
}
await new Promise(r => setTimeout(r, 8000));
await page.screenshot({ path: 'shots/messenger_2_after_begin.png' });

// 게임플레이 입력 시도 (WASD/마우스)
await page.keyboard.down('KeyW');
await new Promise(r => setTimeout(r, 6000));
await page.screenshot({ path: 'shots/messenger_3_move.png' });
await page.keyboard.up('KeyW');
// 드래그 시점
await page.mouse.move(640, 360);
await page.mouse.down();
for (let i = 0; i < 10; i++){ await page.mouse.move(640 - i*30, 360 - i*5); await new Promise(r => setTimeout(r, 100)); }
await new Promise(r => setTimeout(r, 1500));
await page.screenshot({ path: 'shots/messenger_4_look.png' });
await page.mouse.up();
await new Promise(r => setTimeout(r, 4000));
await page.screenshot({ path: 'shots/messenger_5_final.png' });

const state = await page.evaluate(`(() => {
  const c = document.querySelector('canvas');
  return {
    canvas: c ? [c.width, c.height] : null,
    loaderGone: !document.querySelector('#loader'),
    webgl: window.__webgl ? Object.keys(window.__webgl) : null,
    errCount: ${JSON.stringify(logs.filter(l=>l.startsWith('[error]')||l.startsWith('[pageerror]')).length)},
  };
})()`);
console.log('STATE:', JSON.stringify(state));
console.log('--- logs (last 25) ---');
console.log(logs.slice(-25).join('\n'));
await browser.close();
