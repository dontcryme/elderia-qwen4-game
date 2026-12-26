// node tools/metrics.mjs a.png b.png ...  → 스타일 수치. 첫 이미지를 기준으로 삼지 않고 절대 목표 범위로 판정한다.
import sharp from 'sharp'; import { pathToFileURL } from 'node:url';
export async function metrics(f) {
  const { data: d, info: { width: w, height: h } } = await sharp(f).removeAlpha().resize(960, 960, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
  const n = w * h, L = new Float32Array(n), S = new Float32Array(n), bins = new Map(); let sat = 0, dark = 0, det = 0;
  for (let i = 0; i < n; i++) { const r = d[i * 3], g = d[i * 3 + 1], b = d[i * 3 + 2], M = Math.max(r, g, b), m = Math.min(r, g, b); S[i] = M ? (M - m) / M : 0; sat += S[i]; L[i] = (.299 * r + .587 * g + .114 * b) / 255; if (L[i] < .15) dark++; const k = (r >> 5) << 6 | (g >> 5) << 3 | b >> 5; bins.set(k, (bins.get(k) || 0) + 1); }
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; det += Math.abs(L[i] - L[i + 1]) + Math.abs(L[i] - L[i + w]); }
  let acc = 0, b90 = 0; for (const c of [...bins.values()].sort((a, b) => b - a)) { if (acc >= n * .9) break; acc += c; b90++; }
  S.sort(); return { satMean: sat / n, satP90: S[Math.floor(n * .9)], dark: dark / n, detail: det / n, colors90: b90 };
}
export const TARGET = { satMean: [.15, .42], satP90: [0, .62], dark: [0, .03], detail: [0, .038], colors90: [0, 32] };
if (import.meta.url === pathToFileURL(process.argv[1]).href) for (const f of process.argv.slice(2)) {
  const m = await metrics(f); console.log(f); for (const [k, v] of Object.entries(m)) { const [a, b] = TARGET[k], ok = v >= a && v <= b; if (!ok) process.exitCode = 1; console.log(' ', ok ? 'PASS' : 'FAIL', k.padEnd(9), v.toFixed(3), `목표 ${a}~${b}`); }
}
