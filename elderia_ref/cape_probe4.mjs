// 케이프 프로브4: diff 렌더 — cape visible vs hidden 전체 캔버스 readPixels 비교
// diff 픽셀 수 + bbox + 케이프 색상 샘플 = 렌더 여부/위치/색 확정
import { chromium } from 'playwright';
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await br.newPage({ viewport: { width: 1024, height: 768 } });
await pg.goto('http://localhost:8321/?test=1');
await pg.waitForFunction('window.__ready === true', null, { timeout: 120000 });
await pg.evaluate(() => window.__shot('back', {}));
const r = await pg.evaluate(() => {
  const d = window.__DBG;
  let mesh = null; d.scene.traverse((o) => { if (o.name === 'rider_cape') mesh = o; });
  if (!mesh) return { found: false };
  d.camera.updateMatrixWorld(true);
  d.renderer.render(d.scene, d.camera);
  const gl = d.renderer.getContext();
  const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
  const bufA = new Uint8Array(W * H * 4);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, bufA);
  mesh.visible = false;
  d.renderer.render(d.scene, d.camera);
  const bufB = new Uint8Array(W * H * 4);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, bufB);
  mesh.visible = true;
  let diff = 0, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  const colorSum = [0, 0, 0]; let colorN = 0;
  for (let i = 0; i < bufA.length; i += 4){
    const dr = Math.abs(bufA[i] - bufB[i]), dg = Math.abs(bufA[i + 1] - bufB[i + 1]), db = Math.abs(bufA[i + 2] - bufB[i + 2]);
    if (dr + dg + db > 24){
      diff++;
      const p = i / 4, x = p % W, y = Math.floor(p / W);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      colorSum[0] += bufA[i]; colorSum[1] += bufA[i + 1]; colorSum[2] += bufA[i + 2]; colorN++;
    }
  }
  return { found: true, diffPixels: diff, total: W * H,
    pct: +(100 * diff / (W * H)).toFixed(2),
    bbox: diff ? [minX, minY, maxX, maxY] : null,
    avgColor: colorN ? colorSum.map((c) => Math.round(c / colorN)) : null, W, H };
});
console.log('cape diff:', JSON.stringify(r));
await br.close();