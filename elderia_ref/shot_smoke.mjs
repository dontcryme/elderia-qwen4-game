// STEP 1 smoke: ?test=1 로드 → __ready → __shot('back') → stats + 스크린샷
import { chromium } from 'playwright';
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 1024, height: 768 } });
const errs = [];
pg.on('pageerror', (e) => errs.push('PAGEERROR ' + String(e).slice(0, 300)));
pg.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 200)); });
const t0 = Date.now();
await pg.goto('http://localhost:8321/?test=1');
await pg.waitForFunction('window.__ready === true', null, { timeout: 120000 });
console.log('__ready OK', ((Date.now() - t0) / 1000).toFixed(1) + 's');
const stats = await pg.evaluate(() => window.__shot('back', {}));
console.log('back stats:', JSON.stringify(stats));
const pos = await pg.evaluate(() => {
  const d = window.__DBG;
  return { cam: d.camera.position.toArray().map((x) => Math.round(x * 10) / 10),
           rider: [Math.round(d.rider.pos.x * 10) / 10, Math.round(d.rider.pos.y * 10) / 10, Math.round(d.rider.pos.z * 10) / 10],
           fov: d.camera.fov };
});
console.log('camera:', JSON.stringify(pos));
await pg.screenshot({ path: '/mnt/e/dev/llm/fantasy-realm/_dev/shots/smoke_back.png' });
// 판별 실험: __shot 후 직접 렌더(파이프라인 우회) + finish + 7s → back2
await pg.evaluate(async () => {
  const d = window.__DBG;
  d.camera.updateMatrixWorld(true);
  d.renderer.render(d.scene, d.camera);
  const gl = d.renderer.getContext(); if (gl && gl.finish) gl.finish();
  await new Promise((r) => setTimeout(r, 7000));
});
await pg.screenshot({ path: '/mnt/e/dev/llm/fantasy-realm/_dev/shots/smoke_back2.png' });
console.log('back2 captured');
console.log('errors:', errs.length ? JSON.stringify(errs.slice(0, 5)) : 'none');
await br.close();