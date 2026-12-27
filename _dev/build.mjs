// parts/p1..p9 → ../index.html 조립 (단일 HTML 제약: 가이드 2.3절 구역 주석 구조)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const order = ['p1','p0','p2','p3','p4','p5','p6','p7','p11','p12','p8','p10','p13','p9'];
let out = '';
for (const p of order){
  let chunk = readFileSync(join(here, 'parts', p + '.html'), 'utf8');
  if (!chunk.endsWith('\n')) chunk += '\n';
  out += chunk;
}
writeFileSync(join(here, '..', 'index.html'), out);
console.log('index.html written:', out.length, 'bytes,', out.split('\n').length, 'lines');