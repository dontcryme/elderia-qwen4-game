// hero_a vs hero_b 공간 분포 분석 + (재실행 없이) 저장본 비교
import sharp from 'sharp';
const W = 1024, H = 768;
const A = await sharp('/tmp/hero_a.png').ensureAlpha().raw().toBuffer();
const B = await sharp('/tmp/hero_b.png').ensureAlpha().raw().toBuffer();
let diff = 0, sumd = 0;
const rows = new Array(H).fill(0), cols = new Array(W).fill(0);
const cells = [];  // 8x8 그리드 셀별 diff 비율
for (let y = 0; y < H; y++){
  for (let x = 0; x < W; x++){
    const i = (y * W + x) * 4;
    const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]);
    if (d > 12){
      diff++; sumd += d; rows[y]++; cols[x]++;
      const ci = (y >> 6) * 16 + (x >> 7);
      cells[ci] = (cells[ci] || 0) + 1;
    }
  }
}
console.log('diff%', (100 * diff / (W * H)).toFixed(2), 'sum', sumd, 'avgD', (sumd / Math.max(diff, 1)).toFixed(1));
// 8x8 셀 히트맵 (16열 x 12행 → 128px cells)
let map = '';
for (let gy = 0; gy < 12; gy++){
  let row = '';
  for (let gx = 0; gx < 16; gx++){
    const c = cells[gy * 16 + gx] || 0;
    const pct = c / (128 * 64);
    row += pct > 0.5 ? '█' : pct > 0.2 ? '▓' : pct > 0.05 ? '▒' : pct > 0.005 ? '·' : ' ';
  }
  map += row + '\n';
}
console.log(map);
// 평균색 비교 (전체)
let ra = 0, ga = 0, ba = 0, rb = 0, gb = 0, bb = 0;
for (let i = 0; i < A.length; i += 4){ ra += A[i]; ga += A[i + 1]; ba += A[i + 2]; rb += B[i]; gb += B[i + 1]; bb += B[i + 2]; }
const n = A.length / 4;
console.log('avg A:', [ra / n, ga / n, ba / n].map((x) => x.toFixed(1)).join(','), ' avg B:', [rb / n, gb / n, bb / n].map((x) => x.toFixed(1)).join(','));