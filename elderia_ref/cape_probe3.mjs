// 케이프 프로브3: 픽셀 샘플링 — A(colorNode만 제거) vs B(모든 Node 제거+초록)
// cape 파티클 평균/상단/하단 스크린 좌표의 readPixels 값으로 렌더 여부 판정
import { chromium } from 'playwright';
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 1024, height: 768 } });
await pg.goto('http://localhost:8321/?test=1');
await pg.waitForFunction('window.__ready === true', null, { timeout: 120000 });
await pg.evaluate(() => window.__shot('back', {}));

const sample = async (label, mutate) => {
  const r = await pg.evaluate(async (mutSrc) => {
    const d = window.__DBG;
    let mesh = null; d.scene.traverse((o) => { if (o.name === 'rider_cape') mesh = o; });
    const pos = mesh.geometry.getAttribute('position');
    // mutate (문자열 eval — 프로브 전용)
    if (mutSrc) (new Function('mesh', 'd', mutSrc))(mesh, d);
    d.camera.updateMatrixWorld(true);
    d.camera.updateProjectionMatrix();
    d.renderer.render(d.scene, d.camera);
    const gl = d.renderer.getContext();
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    const V = d.rider.pos.constructor;
    const pts = { center: [0, 0, 0] };
    // 상단(y max) / 하단(y min) 파티클
    let imax = 0, imin = 0;
    for (let i = 1; i < pos.count; i++){
      if (pos.getY(i) > pos.getY(imax)) imax = i;
      if (pos.getY(i) < pos.getY(imin)) imin = i;
    }
    pts.top = [pos.getX(imax), pos.getY(imax), pos.getZ(imax)];
    pts.bottom = [pos.getX(imin), pos.getY(imin), pos.getZ(imin)];
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < pos.count; i++){ cx += pos.getX(i); cy += pos.getY(i); cz += pos.getZ(i); }
    pts.center = [cx / pos.count, cy / pos.count, cz / pos.count];
    const out = {};
    const px = new Uint8Array(4);
    for (const [k, p] of Object.entries(pts)){
      const v = new V(p[0], p[1], p[2]).project(d.camera);
      const sx = Math.round((v.x * 0.5 + 0.5) * W);
      const sy = Math.round((v.y * 0.5 + 0.5) * H);   // readPixels y: 아래가 0
      if (sx < 0 || sy < 0 || sx >= W || sy >= H){ out[k] = 'offscreen'; continue; }
      gl.readPixels(sx, sy, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      out[k] = { world: p.map((x) => +x.toFixed(2)), ndc: [+v.x.toFixed(2), +v.y.toFixed(2)], px: [px[0], px[1], px[2]] };
    }
    const gl2 = d.renderer.getContext(); if (gl2 && gl2.finish) gl2.finish();
    await new Promise((r2) => setTimeout(r2, 300));
    return out;
  }, mutate || null);
  console.log(label, JSON.stringify(r));
};

await sample('A colorNode-only:', null);
await sample('B all-nodes+green:', `
  const m = mesh.material;
  for (const k of Object.keys(m)) if (k.endsWith('Node')) m[k] = null;
  m.color.set(0x00ff00);
  m.needsUpdate = true;
`);
await pg.screenshot({ path: '/mnt/e/dev/llm/fantasy-realm/_dev/shots/cape_probe3_B.png' });
await br.close();