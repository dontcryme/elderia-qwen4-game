// 무료 GLB 여러 개(머리+옷+머리카락)를 한 라이더로 조립한다. 원본 파일은 수정하지 않는다.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLORS, paint } from './palette.js';
import { bindRig } from './rider.js';

// 본 이름 자동 인식: Quaternius(UE식), Mixamo, KayKit, Blender식
const P = {
  hips: /^(mixamorig)?(hips|pelvis)$/, spine: /^(mixamorig)?spine(_?0?1)?$/, neck: /^(mixamorig)?neck(_?0?1)?$/, head: /^(mixamorig)?head$/,
  thigh: /^(mixamorig)?(thigh|upleg|upperleg)$/, shin: /^(mixamorig)?(calf|shin|leg|lowerleg)$/, foot: /^(mixamorig)?foot$/,
  upperArm: /^(mixamorig)?(upperarm|arm)$/, foreArm: /^(mixamorig)?(lowerarm|forearm)$/, hand: /^(mixamorig)?hand$/,
};
export function guessBones(names) {
  const m = {}, sideOf = (n) => /left/i.test(n) || /[._]?l$/i.test(n) && !/pelvis|skull|control/i.test(n) ? 'L' : /right/i.test(n) || /[._]?r$/i.test(n) ? 'R' : '';
  for (const n of names) {
    const l = n.toLowerCase();
    for (const k of ['hips', 'spine', 'neck', 'head']) if (P[k].test(l)) m[k] ??= n;
    const s = sideOf(n); if (!s) continue;
    const b = l.replace(/left|right/, '').replace(/[._]?[lr]$/, '');
    for (const k of ['thigh', 'shin', 'foot', 'upperArm', 'foreArm', 'hand']) if (P[k].test(b)) m[k + s] ??= n;
  }
  const need = ['hips', 'spine', 'head', ...['thigh', 'shin', 'foot', 'upperArm', 'foreArm', 'hand'].flatMap((k) => [k + 'L', k + 'R'])], miss = need.filter((k) => !m[k]);
  m.neck ??= m.head; if (miss.length) throw new Error(`본을 찾지 못함: ${miss}. config.bones에 직접 적을 것. 전체 본: ${names}`);
  return m;
}

const names = Object.keys(COLORS), srgb = names.map((n) => { const v = parseInt(COLORS[n].slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; });
function pixels(tex) { const i = tex.image, c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, 256, 256); return x.getImageData(0, 0, 256, 256).data; }

/** 메시를 팔레트로 옮긴다. color: 단색. allow: 텍스처 색을 이 팔레트 색들 중 가장 가까운 것으로 치환(삼각형 단위). */
function repaint(mesh, { color, allow, recolor = {}, passes }, material) {
  let g = mesh.geometry; const src = mesh.material, uv0 = g.attributes.uv;
  if (allow && src.map && uv0) {
    g = g.index ? g.toNonIndexed() : g.clone(); const d = pixels(src.map), u = g.attributes.uv, n = u.count, out = new Float32Array(n * 2), ids = allow.map((a) => { const i = names.indexOf(a); if (i < 0) throw new Error('palette에 없는 색: ' + a); return i; });
    const tri = new Uint8Array(n / 3), flipY = src.map.flipY;
    for (let t = 0; t < n; t += 3) {
      const a = (u.getX(t) + u.getX(t + 1) + u.getX(t + 2)) / 3, b = (u.getY(t) + u.getY(t + 1) + u.getY(t + 2)) / 3, w = (v) => Math.min(255, Math.floor((v - Math.floor(v)) * 256));
      const o = (w(flipY ? 1 - b : b) * 256 + w(a)) * 4; let best = 1e9;
      for (const i of ids) { const s = srgb[i], e = 2 * (s[0] - d[o]) ** 2 + 4 * (s[1] - d[o + 1]) ** 2 + 3 * (s[2] - d[o + 2]) ** 2; if (e < best) { best = e; tri[t / 3] = i; } }
    }
    smooth(g, tri, passes); for (let k = 0; k < tri.length; k++) { const to = recolor[names[tri[k]]]; if (to) { tri[k] = names.indexOf(to); if (!names.includes(to)) throw new Error('palette에 없는 색: ' + to); } }
    for (let k = 0; k < n; k++) { const i = tri[Math.floor(k / 3)]; out[k * 2] = (i % 16 + .5) / 16; out[k * 2 + 1] = (Math.floor(i / 16) + .5) / 16; }
    g.setAttribute('uv', new THREE.BufferAttribute(out, 2));
  } else {
    const i = names.indexOf(color); if (i < 0) throw new Error(`재질 "${src.name}"의 색을 config에 적을 것`);
    g = g.clone(); const n = g.attributes.position.count, out = new Float32Array(n * 2); for (let k = 0; k < n; k++) { out[k * 2] = (i % 16 + .5) / 16; out[k * 2 + 1] = (Math.floor(i / 16) + .5) / 16; }
    g.setAttribute('uv', new THREE.BufferAttribute(out, 2));
  }
  mesh.geometry = g; mesh.material = material;
}
// 이웃 삼각형 다수결로 얼룩을 지운다. 안 하면 얼룩마다 외곽선이 생긴다
function smooth(g, tri, passes = 6) {
  const p = g.attributes.position, by = new Map(), T = tri.length, vs = [];
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`; if (!by.has(k)) by.set(k, []); by.get(k).push(Math.floor(i / 3)); vs.push(k); }
  for (let s = 0; s < passes; s++) { const old = tri.slice(); for (let t = 0; t < T; t++) { const c = {}; for (let j = 0; j < 3; j++) for (const q of by.get(vs[t * 3 + j])) c[old[q]] = (c[old[q]] || 0) + 1; let b = old[t]; for (const k in c) if (c[k] > (c[b] || 0)) b = +k; tri[t] = b; } }
}
// 지정한 본에 주로 붙은 삼각형만 남긴다. 옷 밖으로 몸이 뚫고 나오는 것을 막는다
function keepBones(mesh, re) {
  const g = mesh.geometry.index ? mesh.geometry : mesh.geometry.clone(), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, idx = g.index ? g.index.array : Array.from({ length: si.count }, (_, i) => i), out = [];
  const ok = (v) => { let b = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(v, j) > sw.getComponent(v, b)) b = j; return re.test(mesh.skeleton.bones[si.getComponent(v, b)].name); };
  for (let i = 0; i < idx.length; i += 3) if (ok(idx[i]) && ok(idx[i + 1]) && ok(idx[i + 2])) out.push(idx[i], idx[i + 1], idx[i + 2]);
  mesh.geometry = g.clone(); mesh.geometry.setIndex(out); return out.length / 3;
}
function curlFingers(model, amount) { // T/A 포즈(손바닥 아래)에서 손가락 끝이 아래로 가는 쪽으로 만다
  const v = (n) => n.getWorldPosition(new THREE.Vector3()), pq = new THREE.Quaternion();
  for (const s of ['l', 'r']) {
    const get = (f, i) => model.getObjectByName(`${f}_0${i}_${s}`) || model.getObjectByName(`mixamorig${s === 'l' ? 'Left' : 'Right'}Hand${f[0].toUpperCase() + f.slice(1)}${i}`);
    const a = get('index', 1), z = get('pinky', 1); if (!a || !z) continue;
    const axis = v(z).sub(v(a)).normalize(), dir = v(get('middle', 2) || a).sub(v(get('middle', 1) || a)); if (axis.clone().cross(dir).y > 0) axis.negate();
    for (const f of ['index', 'middle', 'ring', 'pinky']) for (let i = 1; i <= 3; i++) { const b = get(f, i); if (!b) continue; b.parent.getWorldQuaternion(pq); b.quaternion.premultiply(pq).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, amount)).premultiply(pq.invert()); b.updateWorldMatrix(false, true); }
  }
}
function addHat(model, headBone, material) {
  const box = new THREE.Box3(), p = new THREE.Vector3(), h = headBone.getWorldPosition(new THREE.Vector3());
  model.traverse((o) => { if (!o.isSkinnedMesh) return; const g = o.geometry, ix = g.index, n = ix ? ix.count : g.attributes.position.count; for (let k = 0; k < n; k += 3) { o.getVertexPosition(ix ? ix.getX(k) : k, p); o.localToWorld(p); if (p.y > h.y + .08 && Math.hypot(p.x - h.x, p.z - h.z) < .3) box.expandByPoint(p); } });
  const c = box.getCenter(new THREE.Vector3()), r = Math.min(.13, (box.max.x - box.min.x) / 2 + .016), y = box.max.y - .07;
  const cyl = (a, b, hh, yy, col) => paint(new THREE.CylinderGeometry(a, b, hh, 28).translate(0, yy, 0), col);
  const hat = new THREE.Mesh(mergeGeometries([cyl(r * 1.85, r * 1.85, .016, 0, 'hat'), cyl(r * .92, r * 1.04, .11, .06, 'hat'), cyl(r * 1.055, r * 1.07, .03, .024, 'red')]), material);
  hat.name = 'Hat'; hat.castShadow = true; hat.position.set(c.x, y, c.z); hat.rotation.x = -.1; hat.updateMatrixWorld(true); headBone.attach(hat); return hat;
}

/** config: { height, bones?, hat?, curl?, ankle?, parts:[{url, keep?:"head", hide?:["메시이름"], colors?:{재질:색}, allow?:["색",...], recolor?:{찾은색:바꿀색}, smooth?:6}] }
 *  parts[0]의 뼈대를 기준으로 쓰고 나머지는 같은 이름의 본에 다시 묶는다. */
export async function assembleRider(cfg, material) {
  const L = new GLTFLoader(), gs = await Promise.all(cfg.parts.map((p) => L.loadAsync(p.url))), model = gs[0].scene, bones = new Map(), report = [];
  model.updateMatrixWorld(true); model.traverse((o) => { if (o.isBone) bones.set(o.name, o); });
  gs.forEach((g, i) => {
    const part = cfg.parts[i], meshes = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
    for (const m of meshes) {
      if (part.hide?.includes(m.name)) { m.removeFromParent(); continue; }
      if (!m.isSkinnedMesh) { console.warn(`[rider] 리깅 없는 소품 제외: ${m.name}`); m.removeFromParent(); continue; }
      if (part.keep === 'head' && !keepBones(m, /^(mixamorig)?(head|neck)/i)) { m.removeFromParent(); continue; }
      const color = part.colors?.[m.material.name]; repaint(m, { color, allow: color ? null : part.allow, recolor: part.recolor, passes: part.smooth }, material);
      if (i) { // 같은 이름의 본으로 재결합. boneInverses는 각 파일의 것을 유지해야 모양이 안 깨진다
        const bs = m.skeleton.bones.map((b) => { const t = bones.get(b.name); if (!t) throw new Error(`${part.url}: 기준 뼈대에 없는 본 ${b.name}`); return t; });
        const bm = m.bindMatrix.clone(); model.add(m); m.bind(new THREE.Skeleton(bs, m.skeleton.boneInverses), bm);
      }
      m.castShadow = true; m.frustumCulled = false; report.push(m.name);
    }
  });
  const root = new THREE.Group(); root.add(model); root.updateMatrixWorld(true);
  const map = cfg.bones || guessBones([...bones.keys()]), y = (k) => model.getObjectByName(map[k]).getWorldPosition(new THREE.Vector3()).y;
  root.scale.setScalar((cfg.height || 1.66) / (y('head') + (y('head') - y('hips')) * .28 - Math.min(y('footL'), 0))); root.updateMatrixWorld(true);
  curlFingers(root, cfg.curl ?? 1.0); const hat = cfg.hat !== false && addHat(model, model.getObjectByName(map.head), material);
  console.info('[rider]', report.join(', ')); return bindRig(root, map, { hat, ankle: cfg.ankle ?? .09, ball: cfg.ball ?? .11, handBack: cfg.handBack ?? .06, handUp: cfg.handUp ?? .035 });
}

/** 리깅 없는 소품(Kenney 등)을 팔레트 색의 지오메트리 하나로 만든다. 바닥 중심이 원점, 높이는 height(m).
 *  반환값은 그대로 InstancedMesh에 쓰거나 mergeGeometries로 합칠 수 있다. */
export async function loadProp(url, { height, allow, recolor, colors = {}, smooth: passes = 2 } = {}) {
  const g = (await new GLTFLoader().loadAsync(url)).scene, out = []; g.updateMatrixWorld(true);
  g.traverse((m) => {
    if (!m.isMesh) return; const color = colors[m.material.name]; repaint(m, { color, allow: color ? null : allow, recolor, passes }, m.material);
    let q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a);
    const plain = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'uv']) { const s = q.attributes[a], v = new Float32Array(s.count * s.itemSize); for (let i = 0; i < s.count; i++) for (let j = 0; j < s.itemSize; j++) v[i * s.itemSize + j] = s.getComponent(i, j); plain.setAttribute(a, new THREE.BufferAttribute(v, s.itemSize)); }
    out.push(plain.applyMatrix4(m.matrixWorld));
  });
  const geo = mergeGeometries(out); geo.computeBoundingBox(); const b = geo.boundingBox, s = height ? height / (b.max.y - b.min.y) : 1;
  return geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2).scale(s, s, s);
}
