import { Object3D, Vector3 } from 'three'; import { solveTwoBone } from '../src/ik.js'; import assert from 'node:assert';
let worst = 0; for (let k = 0; k < 2000; k++) {
  const R = () => Math.random() * 2 - 1, base = new Object3D(), a = new Object3D(), b = new Object3D(), c = new Object3D(); base.rotation.set(R() * 3, R() * 3, R() * 3); base.scale.setScalar(.01 + Math.random());
  base.add(a); a.add(b); b.add(c); b.position.set(R(), R(), R()).normalize(); c.position.set(R(), R(), R()).normalize().multiplyScalar(.9); a.rotation.set(R(), R(), R()); base.updateMatrixWorld(true);
  const s = base.scale.x, t = new Vector3(R(), R(), R()).normalize().multiplyScalar(s * (.3 + Math.random() * 1.5)).add(a.getWorldPosition(new Vector3()));
  solveTwoBone(a, b, c, t, new Vector3(R(), R(), R())); worst = Math.max(worst, c.getWorldPosition(new Vector3()).distanceTo(t) / s); }
assert(worst < 1e-3, 'IK 오차 ' + worst); console.log('PASS IK 2000회, 최대 상대오차', worst.toExponential(2));
