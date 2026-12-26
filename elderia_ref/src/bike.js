// 자전거 노드 계층 + 운동학. 무료 GLB로 바꿀 때도 아래 노드 이름은 유지한다.
// 좌표 규약: 1유닛=1m, +Y 위, +Z 앞, +X 라이더의 왼쪽
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './palette.js';

export const BIKE = { wheelR: .34, base: 1.02, crankR: .165, crank: [0, .29, -.06], seat: [0, .93, -.24], gear: 2.4, pedalX: .115 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function tube(p, q, r, color, r2 = r, seg = 8) {
  const d = V().subVectors(q, p), g = new THREE.CylinderGeometry(r2, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
  return paint(g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), color);
}
export const box = (w, h, d, x, y, z, color) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);

export function createBike(mat) {
  const mesh = (gs) => { const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = true; return m; };
  const node = (name, parent, pos) => { const o = new THREE.Object3D(); o.name = name; if (pos) o.position.set(...pos); parent?.add(o); return o; };
  const root = node('Bike'), lean = node('Lean', root);
  const { wheelR: R, base } = BIKE, rz = -base / 2, fz = base / 2, bb = V(...BIKE.crank);
  const seatTop = V(0, .84, -.22), head = V(0, .80, .30), rear = V(0, R, rz);

  const frame = [tube(bb, seatTop, .02, 'bike'), tube(bb, V(0, .66, .345), .024, 'bike'), tube(V(0, .70, -.18), head, .02, 'bike'), tube(V(0, .66, .345), V(0, .86, .285), .026, 'bike')];
  for (const s of [-1, 1]) frame.push(tube(V(s * .05, R, rz), bb, .012, 'bike'), tube(V(s * .05, R, rz), V(0, .72, -.185), .012, 'bike'));
  frame.push(paint(new THREE.SphereGeometry(.11, 12, 8).scale(.85, .4, 1.25).translate(0, .87, -.25), 'bag'));
  frame.push(box(.2, .02, .36, 0, .74, rz - .02, 'metal'), box(.13, .28, .3, .13, .57, rz - .02, 'bag'), box(.13, .28, .3, -.13, .57, rz - .02, 'bag'));
  lean.add(mesh(frame));

  const wheelGeo = () => {
    const g = [paint(new THREE.TorusGeometry(R - .022, .022, 8, 36).rotateY(Math.PI / 2), 'tire'), tube(V(-.04, 0, 0), V(.04, 0, 0), .025, 'metal')];
    for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; g.push(tube(V(0, 0, 0), V(0, Math.cos(t) * (R - .04), Math.sin(t) * (R - .04)), .004, 'metal', .004, 4)); }
    return g;
  };
  const wheelRear = node('WheelRear', lean, [0, R, rz]); wheelRear.add(mesh(wheelGeo()));

  const axis = V(0, .20, -.06).normalize();                       // 조향축(헤드튜브 기울기)
  const steer = node('Steer', lean, [0, .86, .285]);
  const L = (x, y, z) => V(x, y - .86, z - .285);
  const fork = [tube(L(0, .86, .285), L(0, 1.0, .245), .018, 'metal'), tube(L(-.29, 1.03, .16), L(.29, 1.03, .16), .014, 'metal'), tube(L(0, 1.0, .245), L(0, 1.03, .16), .014, 'metal')];
  for (const s of [-1, 1]) fork.push(tube(L(s * .045, R, fz), L(s * .045, .72, .33), .013, 'bike'), tube(L(s * .20, 1.03, .16), L(s * .30, 1.03, .13), .02, 'dark'));
  fork.push(tube(L(-.045, .72, .33), L(.045, .72, .33), .015, 'bike'));
  steer.add(mesh(fork));
  const wheelFront = node('WheelFront', steer, [0, R - .86, fz - .285]); wheelFront.add(mesh(wheelGeo()));
  const gripL = node('GripL', steer, [.25, .17, -.14]), gripR = node('GripR', steer, [-.25, .17, -.14]);

  const crank = node('Crank', lean, BIKE.crank), cr = BIKE.crankR;
  crank.add(mesh([tube(V(-.03, 0, 0), V(-.045, 0, 0), .085, 'metal', .085, 18), tube(V(.05, 0, 0), V(.05, -cr, 0), .011, 'metal'), tube(V(-.05, 0, 0), V(-.05, cr, 0), .011, 'metal'), tube(V(-.05, 0, 0), V(.05, 0, 0), .014, 'metal')]));
  const pedalL = node('PedalL', crank, [BIKE.pedalX, -cr, 0]), pedalR = node('PedalR', crank, [-BIKE.pedalX, cr, 0]);
  for (const p of [pedalL, pedalR]) p.add(mesh([box(.1, .022, .09, 0, 0, 0, 'dark')]));
  const seat = node('Seat', lean, BIKE.seat);
  return { root, lean, steer, axis, crank, pedalL, pedalR, wheelFront, wheelRear, gripL, gripR, seat };
}

/** 상태만 갱신하는 순수 함수. input: {throttle 0..1, brake 0..1, steer -1..1} */
export function stepBike(s, input, dt) {
  const g = 9.81, accel = input.throttle * 2.6 - input.brake * 6 * Math.sign(s.v) - .25 * s.v - .02 * s.v * Math.abs(s.v);
  s.v = Math.max(0, s.v + accel * dt); if (s.v < .02 && !input.throttle) s.v = 0;
  const k = (r) => 1 - Math.exp(-r * dt);                         // 프레임레이트 독립 감쇠
  const maxSteer = Math.min(.6, Math.atan(BIKE.base * g * Math.tan(.55) / Math.max(s.v * s.v, .01))); // 기울기 한계 역산
  s.steer += (input.steer * maxSteer - s.steer) * k(6);
  const curv = Math.tan(s.steer) / BIKE.base, ds = s.v * dt;
  s.yaw += curv * ds; s.x += Math.sin(s.yaw) * ds; s.z += Math.cos(s.yaw) * ds;
  s.lean += (-Math.atan(s.v * s.v * curv / g) - s.lean) * k(8);   // 왼쪽(+)으로 돌면 왼쪽(+X)으로 기운다
  s.wheel += ds / BIKE.wheelR;                                    // 미끄러짐 없음
  const resting = s.v < .3 && !input.throttle ? 1 : 0; s.stop += (resting - s.stop) * k(5); // 멈추면 왼발을 땅에
  s.effort += (input.throttle - s.effort) * k(5);
  if (input.throttle > 0) s.crank += ds / BIKE.wheelR / BIKE.gear; // 페달을 안 밟으면 프리휠
  return s;
}
export const bikeState = () => ({ v: 0, steer: 0, yaw: 0, x: 0, z: 0, lean: 0, wheel: 0, crank: 0, effort: 0, stop: 0 });

export function poseBike(b, s) {
  b.root.position.set(s.x, s.y ?? 0, s.z); b.root.rotation.set(s.pitch ?? 0, s.yaw, 0, 'YXZ'); // y, pitch는 지형에서 채운다
  b.lean.rotation.z = s.lean - .12 * s.stop; // 정지하면 왼쪽(+X)으로 기댄다
  b.wheelRear.rotation.x = b.wheelFront.rotation.x = s.wheel;
  b.steer.quaternion.setFromAxisAngle(b.axis, s.steer);
  b.crank.rotation.x = s.crank; b.pedalL.rotation.x = b.pedalR.rotation.x = -s.crank; // 페달은 수평 유지
  b.root.updateMatrixWorld(true);
}
