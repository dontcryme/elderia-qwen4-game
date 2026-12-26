// 케이프 프로브2: __shot 후 (A) 모든 *Node 채널 제거 + 초록색 → 렌더되는지
import { chromium } from 'playwright';
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 1024, height: 768 } });
await pg.goto('http://localhost:8321/?test=1');
await pg.waitForFunction('window.__ready === true', null, { timeout: 120000 });
await pg.evaluate(() => window.__shot('back', {}));
const before = await pg.evaluate(() => {
  const d = window.__DBG;
  let mesh = null; d.scene.traverse((o) => { if (o.name === 'rider_cape') mesh = o; });
  const m = mesh.material;
  const nodes = {};
  for (const k of Object.keys(m)) if (k.endsWith('Node')) nodes[k] = m[k] === null || m[k] === undefined ? 'null' : 'PRESENT';
  return { type: m.type, nodes };
});
console.log('material before:', JSON.stringify(before));
await pg.evaluate(() => {
  const d = window.__DBG;
  let mesh = null; d.scene.traverse((o) => { if (o.name === 'rider_cape') mesh = o; });
  const m = mesh.material;
  for (const k of Object.keys(m)) if (k.endsWith('Node')) m[k] = null;
  m.color.set(0x00ff00);
  m.needsUpdate = true;
});
await pg.evaluate(async () => {
  const d = window.__DBG;
  d.camera.updateMatrixWorld(true);
  d.renderer.render(d.scene, d.camera);
  const gl = d.renderer.getContext(); if (gl && gl.finish) gl.finish();
  await new Promise((r) => setTimeout(r, 7000));
});
await pg.screenshot({ path: '/mnt/e/dev/llm/fantasy-realm/_dev/shots/cape_probe_green.png' });
console.log('green probe captured');
await br.close();