// 종합 프로브: s1/s2 — camera matrix + visible mesh 수 + draws 비교
import { chromium } from 'playwright';
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 1024, height: 768 } });
await pg.goto('http://localhost:8321/?test=1');
await pg.waitForFunction('window.__ready === true', null, { timeout: 120000 });

const probe = () => pg.evaluate(() => {
  const d = window.__DBG;
  d.camera.updateMatrixWorld(true);
  let vis = 0, all = 0; const visNames = {};
  d.scene.traverse((o) => {
    if (o.isMesh || o.isInstancedMesh){
      all++;
      // 가시 체인: 자기 + 조상 전부 visible
      let v = true, p = o;
      while (p){ if (!p.visible){ v = false; break; } p = p.parent; }
      if (v){ vis++; const k = (o.name || o.type).split('_')[0]; visNames[k] = (visNames[k] || 0) + 1; }
    }
  });
  return { all, vis, visNames,
    mw: d.camera.matrixWorld.elements.map((x) => +x.toFixed(3)),
    pm: d.camera.projectionMatrix.elements.map((x) => +x.toFixed(4)),
    near: d.camera.near, far: d.camera.far, zoom: d.camera.zoom,
    shadowOn: d.renderer.shadowMap.enabled };
});

const s1 = await pg.evaluate(() => window.__shot('hero', { crank: 1.1 }));
const p1 = await probe();
console.log('s1 draws:', s1.drawCalls, '| vis:', p1.vis, '/', p1.all, '| near/far:', p1.near, p1.far, '| shadow:', p1.shadowOn);
console.log('s1 visNames:', JSON.stringify(p1.visNames));
console.log('s1 mw:', JSON.stringify(p1.mw));
console.log('s1 pm:', JSON.stringify(p1.pm));

const s2 = await pg.evaluate(() => window.__shot('hero', { crank: 1.1 }));
const p2 = await probe();
console.log('s2 draws:', s2.drawCalls, '| vis:', p2.vis, '/', p2.all, '| near/far:', p2.near, p2.far, '| shadow:', p2.shadowOn);
console.log('s2 visNames:', JSON.stringify(p2.visNames));
console.log('s2 mw:', JSON.stringify(p2.mw));
console.log('s2 pm:', JSON.stringify(p2.pm));
console.log('matrix 동일:', JSON.stringify(p1.mw) === JSON.stringify(p2.mw) && JSON.stringify(p1.pm) === JSON.stringify(p2.pm));
await br.close();