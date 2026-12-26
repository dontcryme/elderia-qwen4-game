// messenger.abeto.co 에셋 전체 다운로드 (study/reference용)
// SPA 폴백(index.html, 1699B text/html)은 실패로 판정
import { execFileSync } from 'child_process';
import { mkdirSync, existsSync, statSync } from 'fs';
import { dirname } from 'path';

const BASE = 'https://messenger.abeto.co/assets/';
const OUT = '/mnt/e/dev/llm/fantasy-realm/_dev/assets/messenger-study/';
mkdirSync(OUT, { recursive: true });

const geos = [];
geos.push('planet.drc', 'grass.drc', 'butterflies.drc');
geos.push('planets/intro/points.drc');
for (const f of ['button','clouds','galaxies','title_vertical','trees','water']) geos.push(`planets/present/intro/${f}.drc`);
for (const f of ['beachfoam_vfx','waterfall_inlet_vfx','waterfall_vfx','waterfallsplash_vfx','smoke-1','water']) geos.push(`planets/present/${f}.drc`);
for (let i = 0; i < 10; i++){
  geos.push(`planets/present/full_${i}.drc`);
  for (const lod of ['full-lod-1','full-lod-2','full-lod-3']) geos.push(`planets/present/${lod}_${i}.drc`);
  geos.push(`planets/present/low/full_${i}.drc`);
  geos.push(`planets/present/low/full-lod-1_${i}.drc`);
  geos.push(`planets/present/low/full-lod-3_${i}.drc`);
}
for (const f of ['1','2','curve-1','curve-2']) geos.push(`birds/${f}.drc`);
for (const f of ['clothes','letterwet','note','offering','postcard','samplebox']) geos.push(`deliveries/${f}.drc`);
const npcs = {
  alien: ['', '-bones', '-idle'],
  boss: ['', '-bones', '-idle'],
  caveman: ['', '-bones', '-idle'],
  chef: ['', '-bones', '-idle'],
  diver: ['', '-bones', '-idle', '-talk-idle', '-talk'],
  'factory-worker-a': ['', '-bones', '-idle'],
  'factory-worker-b': ['', '-bones', '-talk', '-walk', 'curve-1'],
  'factory-worker-c': ['', '-bones', '-idle'],
  'female-scientist': ['', '-bones', '-idle'],
  fox: ['', '-bones', '-idle'],
  'male-scientist': ['', '-bones', '-idle'],
  mountainman: ['', '-bones', '-idle'],
  musician: ['', '-bones', '-idle', '-talk'],
  'office-worker': ['', '-alt', '-bones', '-idle', '-idle-talk', '-talk', '-walk', '-walk-alt'],
  oldwoman: ['', '-bones', '-idle'],
  owl: ['', '-bones', '-idle'],
  scout: ['', '-bones', '-idle'],
  threekid: ['', '-bones', '-idle'],
  'young-lady': ['', '-bones', '-idle', '-talk-idle', '-talk'],
};
for (const [npc, suffixes] of Object.entries(npcs))
  for (const s of suffixes) geos.push(`npcs/present/${npc}/${npc}${s}.drc`);
geos.push('npcs/present/tall-man-curve.drc');
for (const s of ['', '-afk', '-afk1', '-afk2', '-afk3', '-air', '-bones', '-idle', '-run', '-sprint', '-walk'])
  geos.push(`avatar/avatar${s}.drc`);
geos.push('avatar/accessories/base.drc');
for (let i = 1; i <= 7; i++) geos.push(`avatar/accessories/hair${i}.drc`);
for (let i = 1; i <= 9; i++) geos.push(`avatar/accessories/top${i}.drc`);
for (let i = 1; i <= 7; i++) geos.push(`avatar/accessories/bottom${i}.drc`);
for (let i = 1; i <= 7; i++) geos.push(`avatar/accessories/shoes${i}.drc`);
for (let i = 1; i <= 24; i++) geos.push(`emojis/${i}.drc`);   // 개수 불명 — 404는 스킵

const images = [
  'atlas.png', 'butterfly-front-highq.ktx2', 'butterfly-highq.ktx2',
  'clouds_noise_512.ktx2', 'clouds_noise_64.ktx2', 'controls/circles.avif',
  'eye-highq.ktx2', 'galaxy.ktx2', 'grass-blades-highq.ktx2', 'lut.ktx2',
  'mainchar-eye-highq.ktx2', 'mouth-highq.ktx2',
  'noise-simplex-layered-blur-highq.ktx2', 'noise-simplex-layered-pixellated-highq.ktx2',
  'noises-terrain.ktx2', 'particle_sprites.ktx2', 'trails-noise.ktx2',
  'tree-leaves-detail.ktx2', 'tree-leaves.ktx2',
  'uv/uvchecker-srgb.ktx2', 'uv/uvchecker-srgb.png', 'water-noises-highq.ktx2',
];
const audio = [
  'ambiances/base.ogg', 'ambiances/beach.ogg', 'ambiances/city.ogg', 'ambiances/factory.ogg',
  'ambiances/forest.ogg', 'ambiances/temple.ogg', 'ambiances/waterfalls.ogg',
  'camera/whoosh2.ogg', 'camera/zoom-in-5.ogg', 'camera/zoom-off-5.ogg',
  'character/bubble-ends.ogg', 'character/bubble-starts.ogg', 'character/clothes.ogg',
  'character/emoji-ends1.ogg', 'character/emoji-ends2.ogg', 'character/emoji-ends3.ogg',
  'character/emoji-starts1.ogg', 'character/emoji-starts2.ogg', 'character/emoji-starts3.ogg',
  'character/footsteps-water.ogg', 'character/footsteps4.ogg',
  'character/jump-land.ogg', 'character/jump-start.ogg',
  'dialogues/female1.ogg', 'dialogues/female2.ogg', 'dialogues/female3.ogg',
  'dialogues/male1.ogg', 'dialogues/male2.ogg', 'dialogues/male3.ogg', 'dialogues/quest.ogg',
  'music/bgmusic.ogg', 'music/main.ogg', 'bgmusic.ogg',
];

let ok = 0, skip = 0, fail = 0;
const dl = (sub, rel) => {
  const dest = OUT + sub + '/' + rel;
  mkdirSync(dirname(dest), { recursive: true });
  if (existsSync(dest) && statSync(dest).size !== 1699) { skip++; return; }
  try {
    // SPA 폴백(index.html 1699B) 검출: content-type + 크기로 판정
    const meta = execFileSync('curl', ['-s', '--max-time', '60', '-o', dest, '-w', '%{content_type} %{size_download}', BASE + sub + '/' + rel], { stdio: 'pipe' }).toString();
    const [ctype, sizeStr] = meta.split(' ');
    const sz = parseInt(sizeStr, 10);
    if (ctype.includes('text/html') || sz === 1699) {
      execFileSync('rm', ['-f', dest]);
      fail++;
      console.log(`MISS ${sub}/${rel} (${ctype} ${sz}B)`);
      return;
    }
    ok++;
    if (ok % 25 === 0) console.log(`... ${ok} ok / ${skip} skip / ${fail} miss`);
  } catch (e) {
    fail++;
    try { execFileSync('rm', ['-f', dest]); } catch {}
    console.log(`FAIL ${sub}/${rel}: ${e.message.slice(0,80)}`);
  }
};
console.log(`geometries: ${geos.length}, images: ${images.length}, audio: ${audio.length}`);
for (const r of geos) dl('geometries', r);
for (const r of images) dl('images', r);
for (const r of audio) dl('audio', r);
console.log(`DONE ok=${ok} skip=${skip} fail=${fail}`);
