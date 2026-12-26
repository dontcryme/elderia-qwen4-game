// 색은 전부 여기서만 정한다. 16x16 텍스처 1장 = 게임 전체 색.
import * as THREE from 'three/webgpu';

export const COLORS = {
  sky: '#8fc4bf', skyBlob: '#a3d0c8', cloud: '#f4f5ef', sea: '#6fa9a8', seaDeep: '#578f95', foam: '#dcebe4',
  grass: '#7f9c62', grassDark: '#64834f', grassLight: '#9bb071', path: '#c9b590', pathDark: '#b39d79',
  leafA: '#5f8a5a', leafB: '#77a062', leafC: '#4c7350', trunk: '#7b6552',
  stone: '#b3b2a2', stoneDark: '#8f9186', stoneLight: '#cbc8b5', roof: '#56708c', wood: '#8a6a4e', dark: '#3a4348',
  skin: '#e8bf9d', hair: '#4b3a35', shirt: '#ece7d8', pants: '#4a5d7a', shoe: '#6b4636', hat: '#d3a55c', red: '#c4574b',
  bike: '#3f8f98', tire: '#45474a', metal: '#c3c9c6', bag: '#935f40',
};
const N = 16, names = Object.keys(COLORS);

export function makePaletteTexture() {
  const data = new Uint8Array(N * N * 4).fill(255);
  names.forEach((n, i) => {
    const h = parseInt(COLORS[n].slice(1), 16);
    data.set([h >> 16, (h >> 8) & 255, h & 255, 255], i * 4);
  });
  const t = new THREE.DataTexture(data, N, N);
  t.colorSpace = THREE.SRGBColorSpace;            // 빠뜨리면 색이 뜬다
  t.magFilter = t.minFilter = THREE.NearestFilter; // Linear면 옆 칸 색이 샌다
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// 지오메트리의 UV를 팔레트 한 칸으로 모은다. 이후 mergeGeometries로 합칠 수 있다.
export function paint(geo, name) {
  const i = names.indexOf(name);
  if (i < 0) throw new Error(`palette에 없는 색: ${name}`);
  if (geo.index) geo = geo.toNonIndexed();
  const n = geo.attributes.position.count, uv = new Float32Array(n * 2);
  for (let k = 0; k < n; k++) { uv[k * 2] = (i % N + .5) / N; uv[k * 2 + 1] = (Math.floor(i / N) + .5) / N; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(a)) geo.deleteAttribute(a);
  return geo;
}

/** 다운로드한 GLB(스킨 메시 포함)를 팔레트로 옮긴다. map: { 재질이름: 팔레트색 }. 없으면 가장 가까운 색.
 *  이걸 빼먹고 원본 UV에 toonMaterial()을 쓰면 온몸에 격자선이 생긴다(UV가 ID로 쓰이기 때문). */
export function paintModel(model, material, map = {}) {
  const used = {};
  model.traverse((o) => {
    if (!o.isMesh) return;
    if (Array.isArray(o.material)) throw new Error(`${o.name}: 다중 재질. Blender에서 재질별로 분리할 것`);
    let name = map[o.material.name];
    if (!name) {
      const c = o.material.color, k = new THREE.Color(); let best = 1e9;
      for (const n of names) { k.set(COLORS[n]); const d = (k.r - c.r) ** 2 + (k.g - c.g) ** 2 + (k.b - c.b) ** 2; if (d < best) { best = d; name = n; } }
    }
    const i = names.indexOf(name); if (i < 0) throw new Error(`palette에 없는 색: ${name}`);
    used[o.material.name || o.name] = name + (map[o.material.name] ? '' : ' (자동)');
    o.geometry = o.geometry.clone();
    const n = o.geometry.attributes.position.count, uv = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) { uv[k * 2] = (i % N + .5) / N; uv[k * 2 + 1] = (Math.floor(i / N) + .5) / N; }
    o.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.material = material;
  });
  console.info('[palette]', used); return used;
}
