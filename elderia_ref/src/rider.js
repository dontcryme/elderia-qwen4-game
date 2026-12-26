// 라이더. createPlaceholderRider()는 임시 몸, bindRig()는 다운로드한 GLB용. 포즈 함수는 둘이 같다.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './palette.js';
import { tube, box } from './bike.js';
import { solveTwoBone } from './ik.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createPlaceholderRider(mat) {
  const B = {}, bone = (n, p, x, y, z) => { const o = new THREE.Object3D(); o.name = n; o.position.set(x, y, z); p?.add(o); B[n] = o; return o; };
  const add = (o, gs) => { const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = true; o.add(m); };
  const ball = (r, x, y, z, c, s = [1, 1, 1]) => paint(new THREE.SphereGeometry(r, 16, 12).scale(...s).translate(x, y, z), c);
  const hips = bone('hips', null, 0, 0, 0), spine = bone('spine', hips, 0, .1, 0), neck = bone('neck', spine, 0, .40, 0), head = bone('head', neck, 0, .07, 0);
  add(hips, [ball(.135, 0, .03, 0, 'pants', [1.1, .85, 1])]);
  add(spine, [paint(new THREE.CapsuleGeometry(.125, .22, 6, 14).scale(1.12, 1, .85).translate(0, .18, 0), 'shirt'), paint(new THREE.TorusGeometry(.085, .035, 8, 16).rotateX(Math.PI / 2).translate(0, .40, .01), 'red')]);
  const f = .122; // 얼굴: 눈, 코, 볼. 얼굴 없는 구체로 두지 않는다
  add(head, [tube(V(0, -.08, 0), V(0, .04, 0), .045, 'skin'), ball(.135, 0, .13, 0, 'skin', [.95, 1.05, .95]), ball(.142, 0, .155, -.03, 'hair', [1.0, .95, .95]),
    ball(.013, .048, .125, f, 'dark', [1, 1.6, .6]), ball(.013, -.048, .125, f, 'dark', [1, 1.6, .6]), ball(.015, 0, .095, .135, 'skin'),
    ball(.05, 0, .06, -.15, 'hair', [1, 1.5, .8]),
    paint(new THREE.CylinderGeometry(.23, .23, .018, 28).translate(0, .215, 0), 'hat'), paint(new THREE.CylinderGeometry(.115, .135, .11, 24).translate(0, .275, 0), 'hat'), paint(new THREE.CylinderGeometry(.137, .139, .032, 24).translate(0, .242, 0), 'red')]);
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    const th = bone('thigh' + S, hips, s * .085, 0, 0), sh = bone('shin' + S, th, 0, -.43, 0), ft = bone('foot' + S, sh, 0, -.42, 0);
    add(th, [tube(V(0, 0, 0), V(0, -.43, 0), .078, 'pants', .078), ball(.06, 0, -.43, 0, 'pants')].map((g, i) => i ? g : tube(V(0, -.43, 0), V(0, 0, 0), .058, 'pants', .082, 12)));
    add(sh, [tube(V(0, -.36, 0), V(0, 0, 0), .043, 'pants', .058, 12), tube(V(0, -.42, 0), V(0, -.34, 0), .034, 'skin', .036, 10)]);
    add(ft, [ball(.05, 0, -.035, .06, 'shoe', [.85, .75, 2.1]), box(.075, .018, .21, 0, -.072, .06, 'dark')]);
    const ua = bone('upperArm' + S, spine, s * .165, .335, 0), fa = bone('foreArm' + S, ua, 0, -.27, 0), hd = bone('hand' + S, fa, 0, -.25, 0);
    add(ua, [ball(.056, 0, 0, 0, 'shirt'), tube(V(0, -.27, 0), V(0, 0, 0), .043, 'shirt', .056, 12), ball(.044, 0, -.27, 0, 'shirt')]);
    add(fa, [tube(V(0, -.10, 0), V(0, 0, 0), .042, 'shirt', .044, 12), tube(V(0, -.24, 0), V(0, -.09, 0), .025, 'skin', .031, 10)]);
    add(hd, [ball(.042, 0, -.01, .005, 'skin', [.9, 1.1, 1])]);
  }
  return finishRig(hips, B, { ankle: .08 });
}

/** 스킨드 GLB용. map은 assemble.js의 guessBones가 만든다: {hips, spine, neck, head, thighL/R, shinL/R, footL/R, upperArmL/R, foreArmL/R, handL/R} */
export function bindRig(model, map, opt = {}) {
  const B = {};
  for (const [k, n] of Object.entries(map)) { B[k] = model.getObjectByName(n); if (!B[k]) throw new Error(`본 없음: ${n}`); }
  return finishRig(model, B, { ankle: .09, ...opt });
}
function finishRig(root, B, opt) {
  const rest = new Map(Object.values(B).map((b) => [b, [b.position.clone(), b.quaternion.clone()]]));
  root.updateMatrixWorld(true);
  const footQ = {}; for (const S of ['L', 'R']) footQ[S] = B['foot' + S].getWorldQuaternion(new THREE.Quaternion());
  return { root, B, rest, footQ, ...opt };
}

const tmp = V(), tgt = V(), pole = V(), q = new THREE.Quaternion(), qb = new THREE.Quaternion(), e = new THREE.Euler(), pq = new THREE.Quaternion(), qf = new THREE.Quaternion(), tq = new THREE.Quaternion();
function rotWorldAxis(bone, axis, ang) { // 라이더 기준 월드축 회전
  bone.parent.getWorldQuaternion(pq); q.setFromAxisAngle(axis, ang);
  bone.quaternion.premultiply(pq).premultiply(q).premultiply(pq.invert()); bone.updateWorldMatrix(false, true);
}
/** rider.root는 bike.lean의 자식이어야 한다(기울기를 같이 받도록). 매 프레임 poseBike 다음에 호출. */
export function poseRider(r, bike, s, time) {
  for (const [b, [p, qr]] of r.rest) { b.position.copy(p); b.quaternion.copy(qr); }   // 1. 기본 포즈로 리셋
  const { B } = r, effort = s.effort * Math.min(1, s.v / 2);
  bike.lean.getWorldQuaternion(qb);
  const X = V(1, 0, 0).applyQuaternion(qb), Y = V(0, 1, 0).applyQuaternion(qb), Z = V(0, 0, 1).applyQuaternion(qb);
  // 2. 골반을 안장에. 페달링에 맞춰 좌우로 아주 조금 흔든다
  bike.seat.getWorldPosition(tgt).addScaledVector(X, Math.sin(s.crank) * .010 * effort).addScaledVector(Y, .06 + Math.abs(Math.cos(s.crank)) * .005 * effort).addScaledVector(X, .05 * s.stop).addScaledVector(Y, -.12 * s.stop).addScaledVector(Z, .04 * s.stop);
  B.hips.parent.worldToLocal(tgt); B.hips.position.copy(tgt); r.root.updateMatrixWorld(true);
  rotWorldAxis(B.hips, Z, Math.sin(s.crank) * .03 * effort);
  rotWorldAxis(B.spine, X, .34 + .10 * effort + Math.sin(time * 1.8) * .012);         // 3. 상체 숙임 + 호흡
  rotWorldAxis(B.spine, Z, -s.lean * .35 - Math.sin(s.crank) * .025 * effort);        //    기울기 반대로 상체를 세운다
  rotWorldAxis(B.neck, X, -.36 - .10 * effort);                                       // 4. 시선은 앞으로
  rotWorldAxis(B.head, Y, s.steer * .8); rotWorldAxis(B.head, Z, -s.lean * .4);       //    회전 방향을 먼저 본다
  let miss = 0;
  for (const [S, sgn] of [['L', 1], ['R', -1]]) {
    // 5. 다리. 발 앞꿈치(볼)가 페달 위, 발목은 그 뒤 위. 아래로 갈수록 발끝이 내려간다
    const ph = s.crank + (S === 'L' ? 0 : Math.PI), pitch = .12 + .16 * Math.sin(ph) * effort;
    bike['pedal' + S].getWorldPosition(tgt);
    tmp.set(0, r.ankle + .012, -(r.ball ?? .075)).applyEuler(e.set(pitch, 0, 0)).applyQuaternion(qb); tgt.add(tmp);
    if (S === 'L' && s.stop > .001) { bike.root.localToWorld(tmp.set(.30, r.ankle + .01, -.10)); tgt.lerp(tmp, s.stop); tgt.y += Math.sin(s.stop * Math.PI) * .08; } // 포물선으로 내려딛는다
    pole.copy(Z).addScaledVector(X, sgn * .10);
    miss = Math.max(miss, solveTwoBone(B['thigh' + S], B['shin' + S], B['foot' + S], tgt, pole));
    B['foot' + S].parent.getWorldQuaternion(pq);
    B['foot' + S].quaternion.copy(pq.invert()).multiply(q.copy(S === 'L' ? qf.copy(qb).slerp(bike.root.getWorldQuaternion(tq), s.stop) : qb).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), S === 'L' ? pitch * (1 - s.stop) : pitch)).multiply(r.footQ[S]));
    // 6. 팔. 그립을 잡고 팔꿈치는 바깥 아래로
    bike['grip' + S].getWorldPosition(tgt).addScaledVector(Y, r.handUp ?? .02).addScaledVector(Z, -(r.handBack ?? .02));
    pole.copy(X).multiplyScalar(sgn * .7).addScaledVector(Y, -.7).addScaledVector(Z, -.2);
    miss = Math.max(miss, solveTwoBone(B['upperArm' + S], B['foreArm' + S], B['hand' + S], tgt, pole));
  }
  r.root.updateMatrixWorld(true);
  return miss; // 0.01(1cm)을 넘으면 비례가 안 맞는 것
}
