// 모자 리본/스카프용 안정적인 체인. 거리 제약 + dt 상한 + 텔레포트 리셋 + NaN 방어.
import * as THREE from 'three/webgpu';
export function createRibbon(mat, uvCell, { n = 7, len = .055, width = .045 } = {}) {
  const P = Array.from({ length: n }, () => new THREE.Vector3()), O = P.map((p) => p.clone());
  const pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
  for (let i = 0; i < n; i++) { uv.set([uvCell[0], uvCell[1], uvCell[0], uvCell[1]], i * 4); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; // 정점은 월드 좌표: 반드시 scene에 직접 붙인다(머리의 자식 금지)
  let ready = false; const v = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
  const reset = (a, back) => P.forEach((p, i) => { p.copy(a).addScaledVector(back, i * len); O[i].copy(p); });
  function update(anchor, back, right, wind, dt) {
    dt = Math.min(dt, 1 / 30);
    if (!ready || P[0].distanceTo(anchor) > 1 || !P.every((p) => Number.isFinite(p.x + p.y + p.z))) { reset(anchor, back); ready = true; }
    for (let i = 1; i < n; i++) { v.subVectors(P[i], O[i]).multiplyScalar(.92); O[i].copy(P[i]); P[i].add(v).addScaledVector(wind, dt * dt); P[i].y -= 4 * dt * dt; }
    P[0].copy(anchor);
    for (let it = 0; it < 4; it++) for (let i = 1; i < n; i++) { v.subVectors(P[i], P[i - 1]); const d = v.length(); v.multiplyScalar(d > 1e-6 ? len / d : 0); P[i].copy(P[i - 1]).add(v); } // 앞에서 뒤로 고정: 절대 늘어나지 않음
    for (let i = 0; i < n; i++) {
      const w = width * .5 * (1 - i / n * .5); side.copy(right).multiplyScalar(w); up.set(0, 1, 0);
      pos.set([P[i].x + side.x, P[i].y + side.y, P[i].z + side.z, P[i].x - side.x, P[i].y - side.y, P[i].z - side.z], i * 6); nor.set([0, 1, 0, 0, 1, 0], i * 6);
    }
    g.attributes.position.needsUpdate = true;
  }
  const length = () => P.reduce((s, p, i) => i ? s + p.distanceTo(P[i - 1]) : 0, 0);
  return { mesh, update, length, max: len * (n - 1) };
}
