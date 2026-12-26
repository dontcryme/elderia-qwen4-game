import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toonMaterial, createInkPipeline, setupLook } from './style.js';
import { createBike, stepBike, poseBike, bikeState } from './bike.js';
import { createPlaceholderRider, bindRig, poseRider } from './rider.js';
import { createRibbon } from './ribbon.js';
import { createWorld } from './world.js';
import { COLORS, paintModel } from './palette.js';

const Q = new URLSearchParams(location.search);
const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: Q.has('webgl') });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
await renderer.init();

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 300);
const sun = setupLook(renderer, scene), ink = toonMaterial(), soft = toonMaterial({ ink: 0, side: THREE.DoubleSide });
const { pipe, params } = createInkPipeline(renderer, scene, camera);
scene.add(createWorld(ink, soft));
const bike = createBike(ink); scene.add(bike.root);

let rider;
if (Q.get('rig')) {                                     // ?rig=/assets/char.glb&map=/assets/char.map.json
  const [g, map] = await Promise.all([new GLTFLoader().loadAsync(Q.get('rig')), fetch(Q.get('map')).then((r) => r.json())]);
  const m = g.scene; m.updateMatrixWorld(true);
  m.scale.multiplyScalar(1.68 / new THREE.Box3().setFromObject(m, true).getSize(new THREE.Vector3()).y); // 키 1.68m로 통일
  paintModel(m, ink, map.colors);                       // map.json의 "colors": {"재질이름":"팔레트색"}
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  rider = bindRig(m, map.bones);
} else rider = createPlaceholderRider(ink);
bike.lean.add(rider.root);
const names = Object.keys(COLORS), ribMat = toonMaterial({ side: THREE.DoubleSide });
const ribbon = createRibbon(ribMat, [(names.indexOf('red') % 16 + .5) / 16, (Math.floor(names.indexOf('red') / 16) + .5) / 16]); scene.add(ribbon.mesh);

const s = bikeState(), key = {}, input = { throttle: 0, brake: 0, steer: 0 };
s.z = 8; s.yaw = Math.PI; let time = 0, miss = 0;
addEventListener('keydown', (e) => key[e.code] = 1); addEventListener('keyup', (e) => key[e.code] = 0);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

const camPos = new THREE.Vector3(), camAt = new THREE.Vector3(), a = new THREE.Vector3(), bk = new THREE.Vector3(), rt = new THREE.Vector3(), wind = new THREE.Vector3(); let camYaw = s.yaw, first = true;
function step(dt) {
  time += dt; stepBike(s, input, dt); poseBike(bike, s); miss = poseRider(rider, bike, s, time);
  bk.set(-Math.sin(s.yaw), 0, -Math.cos(s.yaw)); rt.set(-bk.z, 0, bk.x);
  rider.B.head.localToWorld(a.set(0, .24, -.14)); if (Q.get('rig')) rider.B.head.getWorldPosition(a).addScaledVector(bk, .14);
  wind.copy(bk).multiplyScalar(1.5 + s.v); wind.y = Math.sin(time * 7) * 2; ribbon.update(a, bk, rt, wind, dt);
}
function followCamera(dt) {
  camYaw += (s.yaw - camYaw) * (first ? 1 : 1 - Math.exp(-3.2 * dt));
  const dist = 3.9 + s.v * .13, f = [Math.sin(camYaw), Math.cos(camYaw)];
  camPos.set(s.x - f[0] * dist - f[1] * .45, 1.95, s.z - f[1] * dist + f[0] * .45); camAt.set(s.x + f[0] * 1.5, 1.05, s.z + f[1] * 1.5);
  camera.position.lerp(camPos, first ? 1 : 1 - Math.exp(-7 * dt)); camera.lookAt(camAt); camera.fov = 42 + s.v * .8; camera.updateProjectionMatrix(); first = false;
}
async function render() { sun.target.position.set(s.x, 0, s.z); sun.position.set(s.x - 14, 22, s.z + 12); pipe.render(); }

// ---- 자동 검증용 훅: 고정 카메라, 고정 시간, 고정 입력 ----
const SHOTS = {                                         // 자전거 기준 상대 카메라 [오른쪽, 위, 앞], fov, 바라보는 높이
  hero: [[-2.3, 1.35, 2.7], 34, .85], side: [[-3.6, 1.0, 0], 32, .85], face: [[-.55, 1.6, 1.55], 26, 1.42], pedal: [[-1.5, .55, .35], 30, .42], back: null,
};
window.__shot = async (name, { v = 5, crank = null, steer = 0 } = {}) => {
  renderer.setAnimationLoop(null); Object.assign(s, bikeState(), { z: 8, yaw: Math.PI, v }); time = 0; camYaw = s.yaw; first = true;
  input.steer = steer; input.throttle = v > 0 ? .55 : 0; for (let i = 0; i < 60; i++) { step(1 / 60); s.v = v; followCamera(1 / 60); }
  if (crank !== null) { s.crank = crank; poseBike(bike, s); miss = poseRider(rider, bike, s, time); }
  const c = SHOTS[name];
  if (c) { const [r, u, f] = c[0], fx = Math.sin(s.yaw), fz = Math.cos(s.yaw); camera.position.set(s.x - fz * r + fx * f, u, s.z + fx * r + fz * f); camera.fov = c[1]; camera.updateProjectionMatrix(); camera.lookAt(s.x, c[2], s.z); }
  await render(); await render();
  const w = (o) => o.getWorldPosition(new THREE.Vector3());
  return { ikMiss: miss, ribbon: ribbon.length() / ribbon.max, lean: s.lean, crank: s.crank, wheel: s.wheel,
    footPedal: ['L', 'R'].map((S) => w(rider.B['foot' + S]).distanceTo(w(bike['pedal' + S]))), handGrip: ['L', 'R'].map((S) => w(rider.B['hand' + S]).distanceTo(w(bike['grip' + S]))),
    drawCalls: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles, backend: renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2' };
};
window.__ink = params;
let last = performance.now();
if (!Q.has('test')) renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, .05); last = now;
  input.throttle = key.KeyW ? 1 : 0; input.brake = key.KeyS ? 1 : 0; input.steer = (key.KeyA ? 1 : 0) - (key.KeyD ? 1 : 0);
  step(dt); followCamera(dt); render();
});
window.__ready = true;
