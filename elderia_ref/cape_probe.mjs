// 케이프 수치 프로브: __ready 시점 + __shot 후 상태 비교 (;colorNode/파티클 좌표/가시성)
import { chromium } from 'playwright';
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 800, height: 450 } });
await pg.goto('http://localhost:8321/?test=1');
await pg.waitForFunction('window.__ready === true', null, { timeout: 120000 });

const probeFn = () => {
  const d = window.__DBG;
  let mesh = null; d.scene.traverse((o) => { if (o.name === 'rider_cape') mesh = o; });
  if (!mesh) return { found: false };
  const pos = mesh.geometry.getAttribute('position');
  let ymin = 1e9, ymax = -1e9, zmin = 1e9, zmax = -1e9, nan = 0;
  for (let i = 0; i < pos.count; i++){
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (!isFinite(x) || !isFinite(y) || !isFinite(z)) { nan++; continue; }
    ymin = Math.min(ymin, y); ymax = Math.max(ymax, y);
    zmin = Math.min(zmin, z); zmax = Math.max(zmax, z);
  }
  const m = mesh.material;
  return { found: true, visible: mesh.visible, nan,
    colorNode: m.colorNode === null ? 'null' : (m.colorNode === undefined ? 'undefined' : 'PRESENT'),
    color: m.color.getHexString(), flatShading: !!m.flatShading,
    opacity: m.opacity, transparent: !!m.transparent, side: m.side,
    yRange: [+ymin.toFixed(2), +ymax.toFixed(2)], zRange: [+zmin.toFixed(2), +zmax.toFixed(2)],
    n: pos.count, rider: d.rider.pos.toArray().map((v) => +v.toFixed(1)),
    frustumCulled: mesh.frustumCulled, backend: window.__BACKEND };
};

console.log('BEFORE __shot:', JSON.stringify(await pg.evaluate(probeFn)));
await pg.evaluate(() => window.__shot('back', {}));
console.log('AFTER  __shot:', JSON.stringify(await pg.evaluate(probeFn)));
await br.close();