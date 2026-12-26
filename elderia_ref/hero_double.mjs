// hero ×2 슛 — 런 내 결정론 테스트: stats(cam/fov/riderPos) + 픽셀 비교
import { chromium } from 'playwright';
import sharp from 'sharp';
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 1024, height: 768 } });
await pg.goto('http://localhost:8321/?test=1');
await pg.waitForFunction('window.__ready === true', null, { timeout: 120000 });
const s1 = await pg.evaluate(() => window.__shot('hero', { crank: 1.1 }));
await pg.screenshot({ path: '/tmp/hero_a.png' });
const s2 = await pg.evaluate(() => window.__shot('hero', { crank: 1.1 }));
await pg.screenshot({ path: '/tmp/hero_b.png' });
console.log('s1:', JSON.stringify({ cam: s1.cam, fov: s1.fov, riderPos: s1.riderPos, draws: s1.drawCalls }));
console.log('s2:', JSON.stringify({ cam: s2.cam, fov: s2.fov, riderPos: s2.riderPos, draws: s2.drawCalls }));
console.log('stats 동일:', JSON.stringify(s1) === JSON.stringify(s2));
for (const k of Object.keys(s1)){
  if (JSON.stringify(s1[k]) !== JSON.stringify(s2[k])) console.log('STATS DIFF:', k, JSON.stringify(s1[k]), '!=', JSON.stringify(s2[k]));
}
console.log('s1 full:', JSON.stringify(s1));
const A = await sharp('/tmp/hero_a.png').raw().toBuffer();
const B = await sharp('/tmp/hero_b.png').raw().toBuffer();
let diff = 0;
for (let i = 0; i < A.length; i += 4){
  if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 12) diff++;
}
console.log('픽셀 diff:', diff, '/', A.length / 4, '=', (100 * diff / (A.length / 4)).toFixed(2) + '%');
await br.close();