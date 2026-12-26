// 디자인 기준을 보여 주는 작은 장면. 큰 색면, 뭉친 나뭇잎, 드문 풀, 듬성한 돌 디테일.
import * as THREE from 'three/webgpu';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './palette.js';
import { box, tube } from './bike.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rng = (s) => () => ((s = Math.imul(s ^ s >>> 15, 1 | s)), (s = s + Math.imul(s ^ s >>> 7, 61 | s) ^ s), ((s ^ s >>> 14) >>> 0) / 4294967296);

function blob(r, x, y, z, color, rand, bump = .16) {          // 잎을 한 장씩 만들지 않고 덩어리로
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position, k = rand() * 9;
  for (let i = 0; i < p.count; i++) {
    const a = V().fromBufferAttribute(p, i), n = Math.sin(a.x * 4 + k) * Math.sin(a.y * 5 + k * 2) * Math.sin(a.z * 4 + k * 3);
    a.multiplyScalar(r * (1 + n * bump * 2)); p.setXYZ(i, a.x + x, a.y * .82 + y, a.z + z);
  }
  g.computeVertexNormals(); return paint(g, color);
}
function tree(rand, x, z, s) {
  const g = [tube(V(x, 0, z), V(x + .1 * s, 1.9 * s, z), .15 * s, 'trunk', .09 * s, 8), tube(V(x, 1.1 * s, z), V(x + .7 * s, 1.9 * s, z + .2 * s), .06 * s, 'trunk', .04 * s, 6)];
  const c = ['leafA', 'leafB', 'leafC'][Math.floor(rand() * 3)];
  for (const [dx, dy, dz, r] of [[0, 2.7, 0, 1.0], [.75, 2.25, .25, .68], [-.7, 2.3, -.2, .72], [.1, 2.2, -.65, .66], [-.1, 3.35, .1, .62]]) g.push(blob(r * s, x + dx * s, dy * s, z + dz * s, c, rand));
  return g;
}
function patch(rand, x, z, rx, rz, y, color, seg = 26) {      // 바닥 텍스처 대신 색면
  const sh = new THREE.Shape(), k = rand() * 9;
  for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, r = 1 + .13 * Math.sin(t * 3 + k) + .07 * Math.sin(t * 5 + k * 2); const X = Math.cos(t) * rx * r, Z = Math.sin(t) * rz * r; i ? sh.lineTo(X, Z) : sh.moveTo(X, Z); }
  return paint(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).translate(x, y, z), color);
}
function castle(cx, cz) {
  const g = [], tower = (x, z, r, h, roof) => {
    g.push(tube(V(x, 0, z), V(x, h, z), r * 1.06, 'stone', r, 20), tube(V(x, h, z), V(x, h + .5, z), r, 'stoneLight', r * 1.18, 20), tube(V(x, h + .5, z), V(x, h + 1.0, z), r * 1.18, 'stoneLight', r * 1.18, 20));
    if (roof) g.push(tube(V(x, h + 1, z), V(x, h + 1 + r * 2.1, z), r * 1.3, 'roof', .02, 20));
    else for (let i = 0; i < 10; i++) { const t = i / 10 * 6.283; g.push(box(.45, .5, .45, x + Math.cos(t) * r * 1.05, h + 1.25, z + Math.sin(t) * r * 1.05, 'stoneLight')); }
    for (let i = 0; i < 9; i++) { const t = 1.57 + Math.sin(i * 7.1) * 1.1; g.push(paint(new THREE.BoxGeometry(.62, .26, .07).translate(0, 0, r * 1.03).rotateY(1.57 - t).translate(x, 1 + (i * .83) % (h - 1.4), z), i % 3 ? 'stoneDark' : 'stoneLight')); } // 벽돌은 몇 장만 암시
    g.push(box(.3, .8, .1, x, h * .72, z + r * 1.03, 'dark'));
  };
  g.push(box(17, 5, 1.1, cx, 2.5, cz, 'stone'), box(17.2, .35, 1.4, cx, 5.1, cz, 'stoneLight'));
  for (let i = -8; i <= 8; i += 1.25) if (Math.abs(i) > .1) g.push(box(.65, .6, .5, cx + i, 5.55, cz + .4, 'stoneLight'));
  for (let i = 0; i < 16; i++) g.push(box(.7, .28, .06, cx + Math.sin(i * 12.9) * 7.5, .7 + (i * .77) % 3.8, cz + .57, i % 3 ? 'stoneDark' : 'stoneLight'));
  tower(cx - 3, cz + .4, 1.35, 6.4, true); tower(cx + 3, cz + .4, 1.35, 6.4, true); tower(cx - 9, cz, 1.7, 5.6, false); tower(cx + 9, cz, 1.7, 5.6, false);
  const arch = new THREE.Shape(); arch.moveTo(-1.1, 0); arch.lineTo(-1.1, 2); arch.absarc(0, 2, 1.1, Math.PI, 0, true); arch.lineTo(1.1, 0);
  g.push(paint(new THREE.ExtrudeGeometry(arch, { depth: .1, bevelEnabled: false }).translate(cx, 0, cz + .56), 'wood'));
  g.push(paint(new THREE.TorusGeometry(1.2, .16, 6, 20, Math.PI).translate(cx, 2, cz + .62), 'stoneLight'), box(9, 4, 5, cx, 7, cz - 5, 'stone'), paint(new THREE.ConeGeometry(6.6, 3, 4).rotateY(Math.PI / 4).scale(1, 1, .62).translate(cx, 10.4, cz - 5), 'roof'));
  return g;
}

export function createWorld(ink, soft) {
  const rand = rng(7), root = new THREE.Group(), add = (gs, m, cast, recv) => { const o = new THREE.Mesh(mergeGeometries(gs), m); o.castShadow = cast; o.receiveShadow = recv; root.add(o); return o; };
  const ground = [patch(rand, 0, 0, 34, 34, 0, 'grass', 60)];
  for (let i = 0; i < 16; i++) ground.push(patch(rand, (rand() - .5) * 46, (rand() - .5) * 46, 1.6 + rand() * 3, 1 + rand() * 2, .004 + i * .0006, rand() > .5 ? 'grassDark' : 'grassLight'));
  add(ground, soft, false, true);
  add([patch(rand, 0, 0, 37, 37, -.35, 'foam', 60), patch(rand, 0, 0, 160, 160, -.5, 'sea', 40)], soft, false, false);
  const path = new THREE.CatmullRomCurve3([V(0, 0, 22), V(.4, 0, 10), V(-.3, 0, 0), V(0, 0, -12.3)]), sh = [], L = path.getSpacedPoints(50);
  L.forEach((p, i) => sh.push([p.x - 1.35 - .12 * Math.sin(i * .42), p.z])); [...L].reverse().forEach((p, i) => sh.push([p.x + 1.35 + .12 * Math.sin(i * .37 + 1), p.z]));
  add([paint(new THREE.ShapeGeometry(new THREE.Shape(sh.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, .02, 0), 'path')], ink, false, true);
  const solid = castle(0, -13); [[-6, 3, 1.15], [6.5, -1, 1.3], [-9, -5, 1.4], [9, 6, 1.1], [-7.5, 11, 1.2], [12, -7, 1.5], [-14, 2, 1.5], [15, 2, 1.3], [-4.5, -7, .8]].forEach(([x, z, s]) => solid.push(...tree(rand, x, z, s)));
  for (let i = 0; i < 14; i++) { const s = rand() > .5 ? 1 : -1; solid.push(blob(.16 + rand() * .3, s * (2 + rand() * 9), .05, (rand() - .5) * 26, i % 2 ? 'stone' : 'stoneDark', rand, .1)); }
  add(solid, ink, true, true);
  const cl = []; for (let i = 0; i < 7; i++) { const a = -2.6 + i * .8, x = Math.sin(a) * 70, z = -Math.cos(a) * 70, y = 20 + rand() * 14; for (let k = 0; k < 4; k++) cl.push(blob(3 + rand() * 3, x + (k - 1.5) * 4.5, y + rand() * 1.5, z, 'cloud', rand)); }
  add(cl, soft, false, false);
  // 풀: 날개 7장짜리 다발을 InstancedMesh 1개로. 높이는 0.12~0.25m (무릎 아래)
  const tuft = []; for (let i = 0; i < 7; i++) { const t = i / 7 * 6.283, h = .13 + (i % 3) * .05; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.016, 0, 0, .016, 0, 0, Math.sin(t) * .02, h, .07]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); tuft.push(paint(g.rotateY(t).translate(Math.cos(t) * .05, 0, Math.sin(t) * .05), 'grassDark')); }
  const im = new THREE.InstancedMesh(mergeGeometries(tuft), soft, 1500), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = Array.from({ length: 60 }, () => [(rand() - .5) * 44, (rand() - .5) * 40]);
  for (let i = 0; i < im.count; i++) { const [a, b] = c[i % 60]; let x = a + (rand() + rand() - 1) * 2.4; const z = b + (rand() + rand() - 1) * 2.4; if (Math.abs(x) < 1.9) x += 3.2 * Math.sign(x || 1); const s = .7 + rand() * .7; im.setMatrixAt(i, m.compose(V(x, 0, z), q.setFromAxisAngle(V(0, 1, 0), rand() * 6.28), V(s, s, s))); }
  im.receiveShadow = true; root.add(im);
  return root;
}
