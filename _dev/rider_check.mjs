// 라이더/자전거 검증 v2 — 프레임 동기화 대기 (헤드리스 0.4fps 대응)
// 설정: q=low + noshadow + turbosim=4 로 시뮬 배속, 대기 Conditions는 __fc 프레임 증가 기준
import { chromium } from 'playwright-core';
const EXE = '/home/dontcryme/.cache/ms-playwright/chromium-1223/chrome-linux64/chrome';
const browser = await chromium.launch({ executablePath: EXE, headless: true,
  args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 800, height: 450 } });

// __fc가 n frames 증가할 때까지 대기 (0.5초 폴링)
const waitFrames = async (page, n) => {
  const t0 = await page.evaluate('window.__fc || 0');
  await page.waitForFunction(`(window.__fc || 0) >= ${t0 + n}`, { timeout: 120000, polling: 400 });
};
const setup = async (page) => {
  await page.evaluate(`window.__fc = 0; (function tick(){ window.__fc++; requestAnimationFrame(tick); })();`);
  await page.evaluate(`(() => { for (const id of ['title','hint','hud','loading','error']){ const el = document.getElementById(id); if (el) el.style.display='none'; } })()`);
};
const capeStats = (page) => page.evaluate(`(() => {
  const D = window.__DBG;
  const cape = D.scene.getObjectByName('rider_cape');
  if (!cape) return { err: 'no cape' };
  cape.geometry.computeBoundingSphere();
  const bs = cape.geometry.boundingSphere;
  const pos = cape.geometry.attributes.position.array;
  let nan = 0, maxY = -1e9, minY = 1e9, maxBack = 0;
  const fx = Math.sin(D.rider.heading), fz = Math.cos(D.rider.heading);
  for (let i = 0; i < pos.length; i += 3){
    if (!isFinite(pos[i]) || !isFinite(pos[i+1]) || !isFinite(pos[i+2])) nan++;
    maxY = Math.max(maxY, pos[i+1]); minY = Math.min(minY, pos[i+1]);
    const back = -((pos[i]-D.rider.pos.x)*fx + (pos[i+2]-D.rider.pos.z)*fz);
    maxBack = Math.max(maxBack, back);
  }
  return { nan, radius: +bs.radius.toFixed(2), ySpan: +(maxY-minY).toFixed(2),
           maxBack: +maxBack.toFixed(2), speed: +D.rider.speed.toFixed(2),
           capeY: +bs.center.y.toFixed(2), riderY: +D.rider.pos.y.toFixed(2) };
})()`);

const URLQ = 'http://localhost:8321/index.html?q=low&noshadow=1&turbosim=4';

// ---- 1) 라이더 모드: 정지 정착 → 주행 ----
{
  const page = await ctx.newPage();
  page.setDefaultTimeout(180000);
  const errs = [];
  page.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await page.goto(URLQ, { waitUntil: 'load' });
  await page.waitForFunction('window.__DBG && window.__DBG.rider', { timeout: 120000 });
  await setup(page);
  await page.mouse.click(400, 225);
  await waitFrames(page, 12);                       // 정지 정착 (망토 12프레임 ≈ 2.4s 시뮬)
  await page.screenshot({ path: 'shots/rider_rear_idle.png' });
  console.log('IDLE  ', JSON.stringify(await capeStats(page)));
  await page.keyboard.down('KeyW');
  await waitFrames(page, 40);                       // 주행 40프레임 ≈ 8s 시뮬 (turbosim4)
  await page.screenshot({ path: 'shots/rider_rear_moving.png' });
  console.log('MOVING', JSON.stringify(await capeStats(page)));
  await waitFrames(page, 40);
  await page.screenshot({ path: 'shots/rider_rear_moving2.png' });
  console.log('MOVING2', JSON.stringify(await capeStats(page)), 'errs:', errs.length, errs.slice(0,2));
  await page.keyboard.up('KeyW');
  await page.close();
}

// ---- 2) 테스트 모드: 측면/얼굴/3-4 정면 (망토 수동 스템) ----
{
  const page = await ctx.newPage();
  page.setDefaultTimeout(180000);
  await page.goto('http://localhost:8321/index.html?q=low&noshadow=1&cam=1', { waitUntil: 'load' });
  await page.waitForFunction('window.__DBG && window.__DBG.rider', { timeout: 120000 });
  await setup(page);
  // 망토 수동 시뮬 4초 (테스트 모드에선 루프가 안 돌리므로)
  await page.evaluate(`(() => { for (let i = 0; i < 240; i++) window.__capeStep(1/60); })()`);
  const place = async (expr, frames=6) => {
    await page.evaluate(expr);
    await waitFrames(page, frames);
  };
  await place(`(() => { const D = window.__DBG, p = D.rider.pos;
    D.camera.position.set(p.x + 2.6, p.y + 1.45, p.z + 0.25);
    D.camera.lookAt(p.x, p.y + 1.05, p.z); })()`);
  await page.screenshot({ path: 'shots/rider_side.png' });
  await place(`(() => { const D = window.__DBG, p = D.rider.pos;
    D.camera.position.set(p.x + 0.25, p.y + 1.85, p.z - 1.45);
    D.camera.lookAt(p.x, p.y + 1.68, p.z); })()`);
  await page.screenshot({ path: 'shots/rider_face.png' });
  await place(`(() => { const D = window.__DBG, p = D.rider.pos;
    D.camera.position.set(p.x + 1.5, p.y + 1.7, p.z - 1.6);
    D.camera.lookAt(p.x, p.y + 1.2, p.z); })()`);
  await page.screenshot({ path: 'shots/rider_front34.png' });
  console.log('test-mode shots done');
  await page.close();
}
await browser.close();
console.log('RIDER_CHECK_V2 DONE');