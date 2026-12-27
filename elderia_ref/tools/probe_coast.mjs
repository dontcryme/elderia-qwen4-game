// 해안 갇힘 탈출 + 물리 회귀 프로브 (fast-forward: __simStep — 렌더 독립·결정론)
// A) 해안×6각도: 해안선 6m 육지 측, 바다를 향하게, W 10s(시뮬) → 탈출+지면 착지?
// B) 심해: (0,700)에서 섬 방향 W 10s → 정지하지 않는 것(변위>3m)?
// C) 내륙 회귀: 스폰에서 W 5s → 정상 주행(변위>8m, 속도>2)
// D) 조향 회귀: 스폰 W 2s → A(heading+)/D(heading−)
import { chromium } from 'playwright'; import { serve } from './serve.mjs';
const srv = await serve(5199);
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 640, height: 480 } });
const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
await pg.goto('http://127.0.0.1:5199/index.html?test=1');
await pg.waitForFunction('window.__ready', null, { timeout: 150000 });
await pg.evaluate("document.querySelector('canvas').click()");
await pg.waitForTimeout(800);

for (const deg of [0, 60, 120, 180, 240, 300]) {
  const r = await pg.evaluate((deg) => {
    const g = window.__getHeight, R = window.__rider, K = window.__keys;
    const a = deg * Math.PI / 180;
    const f = (rr) => g(Math.cos(a) * rr, Math.sin(a) * rr);
    let lo = 250, hi = 640;
    if (f(lo) < 1.15 || f(hi) > 1.15) return { deg, skip: 'no crossing' };
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) > 1.15) lo = m; else hi = m; }
    const shore = (lo + hi) / 2, rr = shore - 6;
    R.pos.x = Math.cos(a) * rr; R.pos.z = Math.sin(a) * rr; R.pos.y = g(R.pos.x, R.pos.z); R.speed = 0;
    R.heading = Math.atan2(Math.cos(a), Math.sin(a));      // 바깥(바다) 방향을 향하게
    const sx = R.pos.x, sz = R.pos.z;
    K.KeyW = true;
    const trace = [];
    for (let c = 0; c < 15; c++) { window.__simStep(60); const d = window.__stuckDiag(); trace.push(`${d.spd}${d.escapeT > 0 ? 'E' : ''}`); }
    K.KeyW = false;
    const disp = Math.hypot(R.pos.x - sx, R.pos.z - sz);
    const eh = g(R.pos.x, R.pos.z);
    return { deg, shore: +shore.toFixed(1), disp: +disp.toFixed(1), endH: +eh.toFixed(2), ok: disp > 5 && eh >= 1.15, trace: trace.join(' ') };
  }, deg);
  console.log('coast', JSON.stringify(r));
}

const deep = await pg.evaluate(() => {
  const R = window.__rider, K = window.__keys;
  R.pos.x = 0; R.pos.z = 700; R.pos.y = 0; R.speed = 0; R.heading = Math.PI;   // 섬(-Z) 방향
  K.KeyW = true; window.__simStep(600); K.KeyW = false;
  const disp = Math.hypot(R.pos.x, R.pos.z - 700);
  return { disp: +disp.toFixed(1), endH: +window.__getHeight(R.pos.x, R.pos.z).toFixed(2), ok: disp > 3 };
});
console.log('deep', JSON.stringify(deep));

const inland = await pg.evaluate(() => {
  const R = window.__rider, K = window.__keys;
  R.pos.set(1.4, 0, -26.5); R.heading = Math.PI; R.speed = 0; R.steer = 0;
  const sx = R.pos.x, sz = R.pos.z;
  K.KeyW = true; window.__simStep(300); K.KeyW = false;
  const disp = Math.hypot(R.pos.x - sx, R.pos.z - sz);
  return { disp: +disp.toFixed(1), spd: +R.speed.toFixed(2), h: +window.__getHeight(R.pos.x, R.pos.z).toFixed(2), ok: disp > 8 && R.speed > 2.0 };
});
console.log('inland', JSON.stringify(inland));

const steer = await pg.evaluate(() => {
  const R = window.__rider, K = window.__keys;
  R.pos.set(1.4, 0, -26.5); R.heading = Math.PI; R.speed = 0; R.steer = 0;
  K.KeyW = true; window.__simStep(120);
  const h0 = R.heading;
  K.KeyA = true; window.__simStep(90); K.KeyA = false;
  const dL = R.heading - h0;
  R.heading = h0; R.steer = 0;
  K.KeyD = true; window.__simStep(90); K.KeyD = false;
  const dR = R.heading - h0;
  K.KeyW = false;
  return { dL: +dL.toFixed(3), dR: +dR.toFixed(3), ok: dL > 0.15 && dR < -0.15 };
});
console.log('steer', JSON.stringify(steer));

// 바다 스크린샷(거품/파도목 확인): 해안선 -40m, 바다 방향
await pg.evaluate(() => {
  const g = window.__getHeight, R = window.__rider;
  let lo = 250, hi = 640; const f = (r) => g(r, 0);
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) > 1.15) lo = m; else hi = m; }
  const r = (lo + hi) / 2 - 40;
  R.pos.x = r; R.pos.z = 0; R.speed = 0; R.heading = Math.atan2(1, 0);
});
await pg.waitForTimeout(2500);
await pg.screenshot({ path: '/home/dontcryme/.hermes/cache/scratch/sea_wave_check.png' });
console.log('errs', errs.slice(0, 5));
await br.close(); srv.close();