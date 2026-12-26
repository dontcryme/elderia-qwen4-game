// probe6: boundingSphere 상태 덤프 + frustumCulled=false 실험 (컬링 가변 인자 확정)
import { chromium } from 'playwright';
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 1024, height: 768 } });
await pg.goto('http://localhost:8321/?test=1');
await pg.waitForFunction('window.__ready === true', null, { timeout: 120000 });

const sphereDump = () => pg.evaluate(() => {
  const d = window.__DBG;
  let nullC = 0, nanC = 0, tinyC = 0; const bad = [];
  d.scene.traverse((o) => {
    if ((o.isMesh || o.isInstancedMesh) && o.frustumCulled !== false){
      const bs = o.geometry.boundingSphere;
      const nm = (o.name || o.type);
      if (!bs) { nullC++; bad.push(nm + ':null'); }
      else if (!isFinite(bs.radius) || !isFinite(bs.center.x)) { nanC++; bad.push(nm + ':nan'); }
      else if (bs.radius < 0.01) { tinyC++; bad.push(nm + ':tiny' + bs.radius.toFixed(4)); }
    }
  });
  return { nullC, nanC, tinyC, bad: bad.slice(0, 20) };
});

console.log('ready spheres:', JSON.stringify(await sphereDump()));
const s1 = await pg.evaluate(() => window.__shot('hero', { crank: 1.1 }));
console.log('s1 draws:', s1.drawCalls);
console.log('after s1 spheres:', JSON.stringify(await sphereDump()));
const s2 = await pg.evaluate(() => window.__shot('hero', { crank: 1.1 }));
console.log('s2 draws:', s2.drawCalls);

// frustumCulled=false 일괄 → s3
await pg.evaluate(() => {
  const d = window.__DBG;
  d.scene.traverse((o) => { if (o.isMesh || o.isInstancedMesh) o.frustumCulled = false; });
});
const s3 = await pg.evaluate(() => window.__shot('hero', { crank: 1.1 }));
console.log('s3 draws (culling off):', s3.drawCalls);
await br.close();