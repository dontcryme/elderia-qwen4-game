// hero_fresh: 독립 페이지 로드 2회 — 첫 shot(런 내 첫 shot)의 실행 간 결정론 테스트
import { chromium } from 'playwright';
import sharp from 'sharp';

async function oneRun(tag){
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await br.newPage({ viewport: { width: 1024, height: 768 } });
  await pg.goto('http://localhost:8321/?test=1');
  await pg.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  const s = await pg.evaluate(() => window.__shot('hero', { crank: 1.1 }));
  await pg.screenshot({ path: `/tmp/fresh_${tag}.png` });
  console.log(tag, 'draws:', s.drawCalls, 'cam:', JSON.stringify(s.cam));
  await br.close();
}
await oneRun('1');
await oneRun('2');

const W = 1024, H = 768;
const A = await sharp('/tmp/fresh_1.png').ensureAlpha().raw().toBuffer();
const B = await sharp('/tmp/fresh_2.png').ensureAlpha().raw().toBuffer();
let diff = 0; const xs = [];
for (let y = 0; y < H; y++){
  for (let x = 0; x < W; x++){
    const i = (y * W + x) * 4;
    if (Math.abs(A[i]-B[i]) + Math.abs(A[i+1]-B[i+1]) + Math.abs(A[i+2]-B[i+2]) > 12){ diff++; if (xs.length < 10) xs.push([x, y]); }
  }
}
console.log('런 간 첫 shot 픽셀 diff:', diff, '/', W*H, '=', (100*diff/(W*H)).toFixed(3) + '%', '샘플:', JSON.stringify(xs));