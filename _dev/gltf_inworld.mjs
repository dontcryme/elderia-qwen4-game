// 인월드 검증: 라이더 텔레포트 + 게임 카메라로 에셋 조망 (루프 정상 가동)
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
const page = await ctx.newPage();
page.setDefaultTimeout(120000);
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0,140)));
await page.goto('http://localhost:8321/index.html', { waitUntil: 'load' });
await page.waitForFunction('window.__GLTF && window.__GLTF.loaded >= 15', { timeout: 90000 });
await page.evaluate(`(() => { for (const id of ['title','hint','hud','loading','error']){ const el = document.getElementById(id); if (el) el.style.display='none'; } })()`);
await page.mouse.click(480, 270);           // 라이더 시작
await new Promise(r => setTimeout(r, 2000));

// viewpoint: [riderX, riderZ, heading, label]
const VPS = [
  [ 2.5, -26.0,  2.68, 'fox'],        // fox (4.5,-30) 정면
  [-4.2, -30.0,  2.97, 'bunny_chicken'], // bunny (-3.5,-33) / chicken (-5,-27.5)
  [ 0.0, -40.0, -2.38, 'cart_deer'],   // cart (-4.5,-44) / deer (6.5,-42)
  [30.0, -54.0,  1.92, 'dragon'],      // dragon (38,-58)
  [ 1.4, -26.5,  3.14, 'spawn_wide'],  // spawn 원본 뷰
];
for (const [x, z, h, label] of VPS){
  await page.evaluate(`(() => {
    const D = window.__DBG;
    D.rider.pos.set(${x}, D.rider.pos.y, ${z});
    D.rider.heading = ${h};
    D.rider.speed = 0;
  })()`);
  await new Promise(r => setTimeout(r, 3500));   // 카메라 ler + 렌더 안착
  await page.screenshot({ path: `shots/gltf_w_${label}.png` });
  const st = await page.evaluate('({speed: window.__DBG.rider.speed, pos: window.__DBG.rider.pos.toArray().map(v=>+v.toFixed(1))})');
  console.log('shot', label, JSON.stringify(st));
}
console.log('ERRORS:', errs.length, errs.slice(0,5).join(' | '));
await browser.close();
