// s1/s2 사이 scene 변화 추적: mesh 수 + 이름 프리픽스 분포 비교
import { chromium } from 'playwright';
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 1024, height: 768 } });
await pg.goto('http://localhost:8321/?test=1');
await pg.waitForFunction('window.__ready === true', null, { timeout: 120000 });
const count = () => pg.evaluate(() => {
  const d = window.__DBG;
  let n = 0; const names = {};
  d.scene.traverse((o) => {
    if (o.isMesh || o.isInstancedMesh){
      n++;
      const p = (o.name || o.type).split('_')[0];
      names[p] = (names[p] || 0) + 1;
    }
  });
  return { meshes: n, children: d.scene.children.length, byPrefix: names,
           gltf: window.__GLTF ? { loaded: window.__GLTF.loaded, failed: window.__GLTF.failed, total: window.__GLTF.total } : null };
});
await pg.evaluate(() => window.__shot('hero', { crank: 1.1 }));
const c1 = await count();
console.log('s1 after:', JSON.stringify(c1));
await pg.evaluate(() => window.__shot('hero', { crank: 1.1 }));
const c2 = await count();
console.log('s2 after:', JSON.stringify(c2));
await br.close();