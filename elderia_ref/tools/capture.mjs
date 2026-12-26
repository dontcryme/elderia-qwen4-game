// node tools/capture.mjs [outDir] ["추가 쿼리"]  →  고정 샷 6장 + 페달 8위상 시트 + stats.json
import { chromium } from 'playwright'; import fs from 'node:fs'; import sharp from 'sharp'; import { serve } from './serve.mjs';
const out = process.argv[2] || 'captures/latest', extra = process.argv[3] || ''; fs.mkdirSync(out, { recursive: true });
const srv = await serve(5199), W = 1024, H = 768;
const br = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.SOFT_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: W, height: H } }), errs = [];
pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const base = process.env.GAME_URL || 'http://127.0.0.1:5199/index.html'; await pg.goto(`${base}${base.includes('?') ? '&' : '?'}test=1&${extra}`); await pg.waitForFunction('window.__ready', null, { timeout: 120000 }).catch(() => errs.push('window.__ready가 120초 안에 true가 되지 않음'));
if (errs.length) { console.error(errs.join('\n')); if (!(await pg.evaluate('!!window.__ready'))) process.exit(1); process.exitCode = 1; }
const stats = {}, shot = async (id, name, o) => { stats[id] = await pg.evaluate(([n, p]) => window.__shot(n, p), [name, o]); await pg.screenshot({ path: `${out}/${id}.png` }); };
await shot('hero', 'hero', { crank: 1.1 }); await shot('side', 'side', { crank: 1.6 }); await shot('face', 'face', {}); await shot('back', 'back', {}); await shot('turn', 'back', { v: 7, steer: .8 });
await shot('idle', 'hero', { v: 0 });
const tiles = [];
for (let i = 0; i < 8; i++) { await shot('p' + i, 'pedal', { crank: i * Math.PI / 4 }); const svg = Buffer.from(`<svg width="512" height="384"><rect width="54" height="44" fill="#fff"/><text x="14" y="34" font-size="32" font-family="sans-serif">${i}</text></svg>`);
  tiles.push({ input: await sharp(await sharp(`${out}/p${i}.png`).resize(512, 384).toBuffer()).composite([{ input: svg, left: 0, top: 0 }]).toBuffer(), left: (i % 4) * 512, top: (i >> 2) * 384 }); fs.rmSync(`${out}/p${i}.png`); }
await sharp({ create: { width: 2048, height: 768, channels: 3, background: '#fff' } }).composite(tiles).png().toFile(`${out}/pedal_sheet.png`);
fs.writeFileSync(`${out}/stats.json`, JSON.stringify(stats, null, 1));
// 숫자로 판정 가능한 것은 VLM에게 묻지 않는다
const S = Object.values(stats), chk = { 'IK 도달(<1cm)': Math.max(...S.map((x) => x.ikMiss)) < .01, '리본 길이(≤1.01)': Math.max(...S.map((x) => x.ribbon)) <= 1.01, '발-페달 거리(<0.16m)': Math.max(...S.filter((x) => x !== stats.idle).flatMap((x) => x.footPedal)) < .16, '손-그립 거리(<0.09m)': Math.max(...S.flatMap((x) => x.handGrip)) < .09, '왼쪽 선회 기울기(>0.2rad)': stats.turn.lean > .2, 'draw call(≤150)': Math.max(...S.map((x) => x.drawCalls)) <= 150 };
for (const [k, v] of Object.entries(chk)) { console.log(v ? 'PASS' : 'FAIL', k); if (!v) process.exitCode = 1; }
console.log('backend', stats.hero.backend, 'draws', stats.back.drawCalls, 'tris', stats.back.triangles, 'ikMiss', Math.max(...S.map((x) => x.ikMiss)).toFixed(4));
await br.close(); srv.close();
