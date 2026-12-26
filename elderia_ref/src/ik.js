// 본 축 방향과 무관하게 동작하는 2본 IK. Mixamo / Quaternius / Blender 리그 공용.
import { Vector3, Quaternion } from 'three';
const a = new Vector3(), b = new Vector3(), c = new Vector3(), dir = new Vector3(), pole = new Vector3(), knee = new Vector3();
const v1 = new Vector3(), v2 = new Vector3(), dq = new Quaternion(), pq = new Quaternion(), t = new Vector3();

function rotateWorld(bone, delta) {               // 월드 회전을 본의 로컬 회전으로 바꿔 적용
  bone.parent.getWorldQuaternion(pq);
  bone.quaternion.premultiply(pq).premultiply(delta).premultiply(pq.invert());
  bone.updateWorldMatrix(false, true);
}

/** root(허벅지/상완) → mid(무릎/팔꿈치) → tip(발목/손목). target, poleDir는 월드 좌표.
 *  호출 전에 반드시 기본 포즈(또는 mixer 결과)로 되돌릴 것. 안 그러면 비틀림이 누적된다. */
export function solveTwoBone(root, mid, tip, target, poleDir) {
  root.updateWorldMatrix(true, true);
  a.setFromMatrixPosition(root.matrixWorld); b.setFromMatrixPosition(mid.matrixWorld); c.setFromMatrixPosition(tip.matrixWorld);
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
  t.copy(target); dir.subVectors(t, a);
  const raw = dir.length();
  const d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 1e-4), (l1 + l2) * .9995);
  dir.divideScalar(raw || 1);
  t.copy(a).addScaledVector(dir, d);
  pole.copy(poleDir).addScaledVector(dir, -pole.copy(poleDir).dot(dir)).normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  knee.copy(a).addScaledVector(dir, x).addScaledVector(pole, y);
  rotateWorld(root, dq.setFromUnitVectors(v1.subVectors(b, a).normalize(), v2.subVectors(knee, a).normalize()));
  b.setFromMatrixPosition(mid.matrixWorld); c.setFromMatrixPosition(tip.matrixWorld);
  rotateWorld(mid, dq.setFromUnitVectors(v1.subVectors(c, b).normalize(), v2.subVectors(t, b).normalize()));
  return raw - d; // >0 이면 못 닿은 거리(m). 안장 높이나 스케일을 고쳐야 한다
}

export function setWorldQuaternion(bone, q) {
  bone.parent.getWorldQuaternion(pq);
  bone.quaternion.copy(pq.invert().multiply(q)); bone.updateWorldMatrix(false, true);
}
