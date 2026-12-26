// capture_diff.mjs — before vs before2 픽셀 차이 분석 (행/열 분포 → 차이 위치 특정)
import sharp from 'sharp';
const pairs = ['back', 'hero', 'side', 'face', 'idle', 'turn'];
const W = 1024, H = 768;
for (const n of pairs){
  const A = await sharp(`captures/before/${n}.png`).ensureAlpha().raw().toBuffer();
  const B = await sharp(`captures/before2/${n}.png`).ensureAlpha().raw().toBuffer();
  let diff = 0, sumd = 0;
  const rows = new Array(H).fill(0), cols = new Array(W).fill(0);
  for (let y = 0; y < H; y++){
    for (let x = 0; x < W; x++){
      const i = (y * W + x) * 4;
      const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]);
      if (d > 12){ diff++; rows[y]++; cols[x]++; sumd += d; }
    }
  }
  const topRows = rows.map((c, y) => [c, y]).filter((r) => r[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 4);
  const topCols = cols.map((c, x) => [c, x]).filter((r) => r[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 4);
  console.log(n.padEnd(5), 'diff%', (100 * diff / (W * H)).toFixed(2).padStart(6), 'sum', String(sumd).padStart(9), 'topRows(y)', JSON.stringify(topRows), 'topCols(x)', JSON.stringify(topCols));
}