// 툰 재질 + 화면공간 잉크 외곽선. three r183+ (RenderPipeline), WebGPU / WebGL2 폴백 공용.
import * as THREE from 'three/webgpu';
import { pass, mrt, output, vec2, vec3, vec4, float, uv, normalView, screenSize, uniform, smoothstep, max, abs,
  dot, mix, sin, floor, fract, perspectiveDepthToViewZ } from 'three/tsl';
import { makePaletteTexture, COLORS } from './palette.js';

const ramp = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat); // 3톤. 가장 어두운 값도 150: 검게 죽지 않게
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const palette = makePaletteTexture();

// ink: 0이면 외곽선 제외(하늘, 풀, 구름). 팔레트 칸 번호가 곧 ID라서 색이 바뀌는 경계에도 선이 생긴다.
export function toonMaterial({ ink = 1, map = palette, side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshToonNodeMaterial({ map, gradientMap: ramp, side });
  const cell = floor(uv().mul(16));
  const id = fract(cell.x.mul(.137).add(cell.y.mul(.311)).add(.05));
  m.mrtNode = mrt({ inkData: vec4(normalView.mul(.5).add(.5), id.mul(.9).add(.1).mul(ink)) });
  return m;
}

export function createInkPipeline(renderer, scene, camera) {
  const p = {
    thickness: uniform(1.25),      // 화면 px
    wobble: uniform(.9),           // 손그림 흔들림 px
    fadeStart: uniform(45), fadeEnd: uniform(140), // 먼 선은 옅게: 원경 노이즈 방지
    color: uniform(new THREE.Color('#33424a')),    // 순검정 금지
    strength: uniform(.92),
  };
  const scenePass = pass(scene, camera);
  scenePass.setMRT(mrt({ output, inkData: vec4(.5, .5, 1, 0) }));
  const colorTex = scenePass.getTextureNode('output');
  const inkTex = scenePass.getTextureNode('inkData');
  const depthTex = scenePass.getTextureNode('depth');
  const near = uniform(camera.near), far = uniform(camera.far);
  const viewDist = (c) => perspectiveDepthToViewZ(depthTex.sample(c).r, near, far).negate();

  const px = vec2(1).div(screenSize);
  const st = uv();
  const w = vec2(sin(st.y.mul(61).add(sin(st.x.mul(23)).mul(2))), sin(st.x.mul(67).add(sin(st.y.mul(19)).mul(2)))).mul(p.wobble).mul(px);
  const c0 = st.add(w), o = px.mul(p.thickness);
  const taps = [vec2(1, 1), vec2(-1, -1), vec2(-1, 1), vec2(1, -1)].map((d) => c0.add(d.mul(o)));

  const dc = viewDist(c0), ic = inkTex.sample(c0);
  const [d1, d2, d3, d4] = taps.map(viewDist);
  const [i1, i2, i3, i4] = taps.map((t) => inkTex.sample(t));
  // 2차 미분: 비스듬한 바닥에서 1차 미분이 내는 가짜 선을 없앤다
  const depthEdge = smoothstep(.02, .06, max(abs(d1.add(d2).sub(dc.mul(2))), abs(d3.add(d4).sub(dc.mul(2)))).div(dc));
  const nd = (a, b) => float(1).sub(dot(a.xyz.mul(2).sub(1), b.xyz.mul(2).sub(1)));
  const normalEdge = smoothstep(.35, .7, max(nd(i1, i2), nd(i3, i4)));
  const idEdge = smoothstep(.01, .03, max(abs(i1.a.sub(i2.a)), abs(i3.a.sub(i4.a))));
  // ink=0 재질이 하나라도 섞인 곳: 선이 있는 물체의 실루엣만 남기고 나머지는 버린다
  const anyInk = smoothstep(.02, .06, max(ic.a, max(max(i1.a, i2.a), max(i3.a, i4.a))));
  const nearest = d1.min(d2).min(d3).min(d4);
  const fade = float(1).sub(smoothstep(p.fadeStart, p.fadeEnd, nearest));
  const edge = max(depthEdge, max(normalEdge, idEdge)).mul(anyInk).mul(fade).mul(p.strength);

  const pipe = new (THREE.RenderPipeline || THREE.PostProcessing)(renderer) /* r183에서 이름 변경 */;
  pipe.outputNode = vec4(mix(colorTex.rgb, vec3(p.color), edge), 1);
  return { pipe, params: p, updateCamera() { near.value = camera.near; far.value = camera.far; } };
}

export function setupLook(renderer, scene) {
  renderer.toneMapping = THREE.NoToneMapping;     // ACES/AgX는 팔레트 색을 바꾼다
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  scene.background = new THREE.Color(COLORS.sky);
  const sun = new THREE.DirectionalLight('#fff3dc', 2.0);
  sun.position.set(-14, 22, 12); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 80 });
  scene.add(sun, sun.target, new THREE.HemisphereLight('#dcefee', '#b9bfa0', 1.25)); // 그림자 속도 중간톤 유지
  return sun;
}
