# P4 가이드 — "자전거 타는 느낌"과 "게임다운 사실감" 만들기

> 이 문서는 `WEBGPU_FANTASY_ISLAND_GUIDE.md`(기본 가이드)의 후속 지시서다. 기본 가이드의 규칙(단일 HTML, `three/webgpu`만 import, TSL, 시드 RNG)은 그대로 유지한다.
> **0절 → 1절 → 2절 순서는 반드시 지킨다.** 성능과 조작이 고장 난 상태에서 비주얼을 손보면 안 된다.
> 보고는 한국어로만 한다.

---

## 현재 상태 진단 (최신 스크린샷 기준)

| 문제 | 관찰 내용 | 심각도 |
|---|---|---|
| **draw call 107,066개** | HUD에 `45 fps · 107066 draws`로 표시됨. 무언가(돌 블록, 잔디, 꽃, 스포크 등)를 개별 Mesh로 만들었다 | 🔴 최우선 |
| **조작이 자전거가 아니다** | 카메라가 옆에서 고정, W/A/S/D가 월드 축으로 평행이동. 자전거가 방향을 틀지도, 기울지도 않는다 | 🔴 최우선 |
| 자전거 모델 방향 | 모델의 앞쪽과 이동 방향이 다르다(옆으로 미끄러지듯 보임) | 🔴 |
| 떠 있는 빨간 막대 | 화면 왼쪽 공중에 빨간 막대가 떠 있다. 부모에서 떨어진 오브젝트(깃대나 핸들 등) | 🟠 |
| 망토 | 등에 붙은 빨간 판자. 천처럼 움직이지 않는다 | 🟠 |
| 다리 | 페달에 발이 붙어 있지 않고, 크랭크와 연동되지 않는다 | 🟠 |
| 땅 | 희고 푸르스름한 얼룩 무늬. 눈밭이나 콘크리트처럼 보인다(알베도가 너무 밝고, 하늘 반사가 강하다). 길과 잔디가 없다 | 🟠 |
| 성 | 가로줄이 반복되는 매끈한 플라스틱 원통. 색 변화, 풍화, AO가 없다 | 🟡 |
| 장면 구성 | 평지, 바다, 덤불 몇 개, 성만 있다. 전경·중경·원경의 층이 없고, 길이 없고, 생명체가 안 보인다 | 🟠 |
| UI | 텍스트 한 줄뿐. 속도계, 지도, 타이틀이 없다 | 🟡 |

### 목표 레퍼런스에서 "게임 같은 느낌"이 나는 이유 (분석)
레퍼런스 이미지 2장에서 확인되는 요소다. **디자인(이름, 로고, 해바라기 계곡, 떠 있는 섬 구성)을 그대로 베끼지 말고, 아래 기법만 가져온다.** 우리 세계는 중세 하이판타지 섬이다.

1. **길이 화면을 이끈다.** 바퀴 자국이 난 흙길이 화면 아래에서 시작해 원경의 랜드마크(성)로 휘어 들어간다. 플레이어는 자연스럽게 그 길을 따라간다.
2. **층이 있다.** 전경(카메라 바로 옆의 큰 꽃, 키 큰 풀, 울타리) → 중경(들판, 나무, 집, 풍차) → 원경(눈 덮인 산맥, 안개로 흐려짐) → 하늘(입체적인 적운).
3. **밀도가 높다.** 길가에 풀과 꽃이 수천 개씩 군집해 있다. 빈 땅이 거의 보이지 않는다.
4. **랜드마크가 하나 있다.** 높은 곳에 있는 성(레퍼런스는 폭포가 흐르는 공중 섬). 어디서든 보이고, 가고 싶어진다.
5. **생명체가 보인다.** 연못에 떠 있는 오리, 하늘의 새 떼, 성 근처를 나는 용.
6. **캐릭터가 주인공이다.** 화면 아래 중앙 약간 아래, 뒤에서 본 3인칭. 망토가 속도에 따라 뒤로 날린다. 짐가방, 모자 같은 디테일이 있다.
7. **빛이 따뜻하다.** 낮은 태양, 채도 높은 파란 하늘, 따뜻한 색보정, 약한 블룸, 부드러운 그림자, 접지 AO.
8. **UI가 게임임을 알려준다.** 로고, 속도계(km/h), 주행 거리, 원형 미니맵, 키 안내, 사운드·카메라·일시정지 버튼.

### 현실적인 목표 설정 (중요)
레퍼런스의 캐릭터(얼굴, 옷 주름, 천 망토)와 성은 **미리 제작된 3D 모델일 가능성이 높다.** 순수하게 코드로 생성한 지오메트리로 같은 수준의 디테일을 내는 것은 현실적으로 어렵다. 그래서 두 트랙으로 나눈다.

- **트랙 A (권장, 챌린지 규칙이 허용할 경우):** HTML 파일은 하나로 유지하되, **CC0 GLB 모델을 CDN에서 불러온다** (3절).
- **트랙 B (순수 절차적):** 같은 *구성, 빛, 조작감, UI*를 목표로 하고, 형태 디테일은 따뜻한 반실사(painterly) 스타일로 타협한다.

**어느 트랙이든 0~2절과 4~7절은 공통이다.** 게임 같은 느낌의 대부분은 모델 디테일이 아니라 조작, 카메라, 구성, 빛, UI에서 나온다.

---

## 0절. 성능: draw call을 300개 이하로 (P4-0)

### 0.1 원인 찾기
아래 함수를 디버그 키(예: `F2`)에 연결해 실행하고, 결과를 보고에 포함한다.
```js
function auditDrawCalls(root) {
  const byName = new Map();
  let meshes = 0;
  root.traverse(o => {
    if (!o.isMesh && !o.isSprite && !o.isLine && !o.isPoints) return;
    meshes++;
    // 이름이 없으면 부모 체인으로 이름을 만든다
    let key = o.name || o.parent?.name || o.geometry?.type || 'unnamed';
    if (o.isInstancedMesh) key += ' [instanced x' + o.count + ']';
    byName.set(key, (byName.get(key) || 0) + 1);
  });
  const top = [...byName.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);
  console.table(top);
  console.log('total mesh-like objects:', meshes, 'drawCalls:', renderer.info.render.drawCalls);
}
```
- **모든 생성 함수에서 만든 오브젝트에 `name`을 붙인다**(`castle.stoneBlock`, `bike.spoke` 등). 그래야 추적할 수 있다.
- 그림자도 draw call을 한 번 더 만든다. 그림자를 드리울 필요가 없는 작은 물체(풀, 꽃, 스포크)는 `castShadow = false`.

### 0.2 고치는 규칙
| 패턴 | 처리 |
|---|---|
| 같은 지오메트리가 여러 번 반복됨 (돌 블록, 흉벽 톱니, 꽃, 풀, 바위, 나무, 울타리 기둥, 새) | `InstancedMesh` 하나로 |
| 움직이지 않는 서로 다른 부품, 같은 재질 (성 전체, 집 한 채, 자전거 프레임) | `mergeGeometries()`(`three/addons/utils/BufferGeometryUtils.js`)로 **재질별로 하나씩** 합친다 |
| 성벽의 돌 블록을 지오메트리로 하나씩 만듦 | **만들지 않는다.** 원통·벽은 하나의 메시로 두고, 돌 블록 패턴은 TSL 재질(색 + 노멀)로 그린다 (기본 가이드 8.2절) |
| 스포크 32개 × 바퀴 2개를 각각 Mesh로 | 바퀴 하나를 merge해서 지오메트리 1개로 |

### 0.3 합격 기준
- `renderer.info.render.drawCalls` < **300** (그림자 패스 포함 시 < 600)
- 같은 장면에서 FPS가 크게 올라야 한다. 수치를 전후로 보고한다.

---

## 1절. 자전거 조작과 카메라 (P4-1) — 핵심

### 1.1 원칙
- **자전거는 "방향(heading)"을 가진다.** W는 앞으로 페달, S는 브레이크, A/D는 **핸들을 꺾는다.** 절대로 월드 X/Z 축으로 평행이동하지 않는다.
- 이동 방향은 항상 `heading`에서 계산한다. 자전거는 옆으로 움직일 수 없다.
- 카메라는 **자전거 뒤쪽 위**에 있고, 자전거가 돌면 같이 돈다(지연을 두고 부드럽게).

### 1.2 좌표 규약 (반드시 통일)
- 자전거의 **로컬 앞쪽은 +Z**, 위쪽은 +Y.
- `bikeRoot.rotation.order = 'YXZ'`, `rotation.y = heading`, `rotation.x = -pitch`, `rotation.z = lean`.
- heading이 θ일 때 앞쪽 벡터는 `(sin θ, 0, cos θ)`이다(Three.js에서 Y축으로 θ 회전하면 로컬 +Z가 이 방향이 된다).
- **이미 만든 자전거·캐릭터 모델이 +X 방향을 보도록 만들어졌다면**, 모델을 고치지 말고 래퍼 그룹에서 보정한다.
```js
const bikeRoot = new THREE.Group();        // 물리 상태가 적용되는 그룹 (앞 = +Z)
const bikeModelFix = new THREE.Group();    // 모델의 방향 보정용
bikeModelFix.rotation.y = -Math.PI / 2;    // 모델이 +X를 보고 있다면. 실제 방향을 AxesHelper로 확인하고 값을 정한다
bikeModelFix.add(bikeModel, riderModel);
bikeRoot.add(bikeModelFix);
// 디버그: bikeRoot.add(new THREE.ArrowHelper(new THREE.Vector3(0,0,1), new THREE.Vector3(0,1.5,0), 2, 0x00ff00));
// 초록 화살표와 자전거 앞바퀴 방향이 일치해야 한다
```

### 1.3 자전거 물리 (그대로 사용 가능한 코드)
```js
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; });
addEventListener('keyup',   e => { keys[e.code] = false; });
addEventListener('blur',    () => { for (const k in keys) keys[k] = false; });

const P = {
  wheelBase: 1.05, wheelR: 0.35,
  maxSpeed: 9.0,        // m/s (약 32 km/h)
  pedalForce: 3.2,      // m/s^2
  brakeForce: 7.0,
  airDrag: 0.012,       // * v^2
  rolling: 0.25,        // 노면 저항 (잔디 위에서는 3배)
  maxSteer: 0.5,        // rad, 저속일 때 최대 조향각
  steerResponse: 7.0,
  g: 9.8,
  gearRatio: 2.6,       // 크랭크 1바퀴 = 바퀴 2.6바퀴
};

const bike = {
  pos: new THREE.Vector3(START_X, 0, START_Z),
  heading: START_HEADING,  // 시작 위치에서 길 방향을 바라보게 설정
  speed: 0, steer: 0, lean: 0, pitch: 0,
  wheelAngle: 0, crankAngle: 0, pedaling: false,
};

const _fwd = new THREE.Vector3();
const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

function updateBike(dt) {
  const throttle = (keys.KeyW || keys.ArrowUp) ? 1 : 0;
  const brake    = (keys.KeyS || keys.ArrowDown) ? 1 : 0;
  const steerIn  = ((keys.KeyA || keys.ArrowLeft) ? 1 : 0) - ((keys.KeyD || keys.ArrowRight) ? 1 : 0);
  if (cruise) { /* Space로 토글: 현재 속도를 유지하도록 throttle 계산 */ }

  // 조향: 빠를수록 조향각이 작아진다
  const steerLimit = P.maxSteer / (1 + bike.speed * 0.18);
  bike.steer = damp(bike.steer, steerIn * steerLimit, P.steerResponse, dt);

  // 앞뒤 바퀴 위치에서 지형 높이 → 경사(pitch)
  _fwd.set(Math.sin(bike.heading), 0, Math.cos(bike.heading));
  const hb = P.wheelBase / 2;
  const hFront = getHeight(bike.pos.x + _fwd.x * hb, bike.pos.z + _fwd.z * hb);
  const hRear  = getHeight(bike.pos.x - _fwd.x * hb, bike.pos.z - _fwd.z * hb);
  bike.pitch = Math.atan2(hFront - hRear, P.wheelBase);

  // 가속도
  const onRoad = roadMask(bike.pos.x, bike.pos.z) > 0.5;   // 5.1절의 길 마스크
  const rolling = P.rolling * (onRoad ? 1 : 3);
  let a = throttle * P.pedalForce * (1 - bike.speed / P.maxSpeed)
        - brake * P.brakeForce
        - P.airDrag * bike.speed * bike.speed
        - rolling
        - P.g * Math.sin(bike.pitch);          // 오르막이면 감속, 내리막이면 가속
  bike.speed = Math.max(0, bike.speed + a * dt);
  if (bike.speed < 0.05 && !throttle) bike.speed = 0;

  // 방향 전환 (자전거 운동학 모델)
  bike.heading += bike.speed * Math.tan(bike.steer) / P.wheelBase * dt;
  _fwd.set(Math.sin(bike.heading), 0, Math.cos(bike.heading));

  // 이동 (+ 물, 급경사, 섬 경계에서 막기)
  const nx = bike.pos.x + _fwd.x * bike.speed * dt;
  const nz = bike.pos.z + _fwd.z * bike.speed * dt;
  if (isRideable(nx, nz)) { bike.pos.x = nx; bike.pos.z = nz; }
  else { bike.speed *= 0.3; }
  bike.pos.y = (hFront + hRear) / 2;

  // 기울기: 실제 자전거의 코너링 기울기 = atan(v^2 / (R*g)), R = 휠베이스/tan(조향)
  const leanTarget = -Math.atan((bike.speed * bike.speed * Math.tan(bike.steer)) / (P.wheelBase * P.g));
  bike.lean = damp(bike.lean, THREE.MathUtils.clamp(leanTarget, -0.6, 0.6), 5, dt);

  // 바퀴와 크랭크
  bike.wheelAngle += bike.speed * dt / P.wheelR;
  bike.pedaling = throttle > 0 && bike.speed > 0.1;
  if (bike.pedaling) bike.crankAngle += (bike.speed * dt / P.wheelR) / P.gearRatio;
  // 페달을 밟지 않으면 크랭크는 멈춘다(관성 주행)

  // 그래픽 적용
  bikeRoot.position.copy(bike.pos);
  bikeRoot.rotation.set(-bike.pitch, bike.heading, bike.lean, 'YXZ');
  frontWheel.rotation.x = bike.wheelAngle;   // 바퀴 축이 로컬 X라고 가정. 모델에 맞게 확인
  rearWheel.rotation.x  = bike.wheelAngle;
  forkPivot.rotation.y  = bike.steer;        // 포크+앞바퀴+핸들을 묶은 그룹. 원점 = 헤드튜브 위치
  crankPivot.rotation.x = bike.crankAngle;
}
```
- `isRideable(x, z)`: 물 높이보다 높고, 경사가 너무 급하지 않고(앞뒤 높이 차이로 판정), 섬 안쪽이면 `true`.
- 부호 확인: A를 누르면 화면에서 **왼쪽으로** 돌고 **왼쪽으로** 기울어야 한다. 반대로 움직이면 `steerIn`이나 `lean`의 부호를 뒤집는다(모델 보정 회전에 따라 달라질 수 있다).

### 1.4 추적 카메라
```js
const camState = { pos: new THREE.Vector3(), look: new THREE.Vector3(), mode: 'chase' };
const CHASE = { back: 5.2, up: 2.1, side: 0.6, lookAhead: 5.0, lookUp: 1.3 };

function updateCamera(dt) {
  if (camState.mode !== 'chase') return updateCinemaCamera(dt); // V 키로 전환
  _fwd.set(Math.sin(bike.heading), 0, Math.cos(bike.heading));
  const right = new THREE.Vector3(-_fwd.z, 0, _fwd.x); // 오른쪽 벡터 = fwd × up

  // 속도가 빠를수록 조금 더 뒤, 조금 더 낮게
  const sp = bike.speed / P.maxSpeed;
  const desired = bike.pos.clone()
    .addScaledVector(_fwd, -(CHASE.back + sp * 1.5))
    .addScaledVector(right, CHASE.side)
    .add(new THREE.Vector3(0, CHASE.up - sp * 0.3, 0));
  // 지형 아래로 들어가지 않게
  desired.y = Math.max(desired.y, getHeight(desired.x, desired.z) + 0.8);

  const lookTarget = bike.pos.clone()
    .addScaledVector(_fwd, CHASE.lookAhead)
    .add(new THREE.Vector3(0, CHASE.lookUp, 0));

  camState.pos.lerp(desired, 1 - Math.exp(-4.0 * dt));      // 위치는 약간 늦게 따라온다
  camState.look.lerp(lookTarget, 1 - Math.exp(-8.0 * dt));  // 시선은 빠르게
  camera.position.copy(camState.pos);
  camera.lookAt(camState.look);

  // 속도감: FOV를 넓힌다. 자전거 기울기의 15%만 카메라 롤로 반영(멀미 방지)
  camera.fov = damp(camera.fov, 58 + sp * 10, 3, dt);
  camera.rotateZ(bike.lean * 0.15);
  camera.updateProjectionMatrix();
}
```
- 시작할 때 `camState.pos`와 `camState.look`을 목표 위치로 바로 설정한다(첫 프레임에 날아오는 현상 방지).
- `V` 키 시네마 모드: (1) 추적 (2) 옆에서 나란히 달리는 시점 (3) 높은 곳에서 천천히 도는 드론 시점. 현재의 공전 카메라는 (3)이나 타이틀 화면으로 재활용한다.
- 마우스 드래그로 카메라를 잠깐 돌려볼 수 있고, 놓으면 다시 뒤로 돌아오게 하면 좋다(선택).

### 1.5 자동 자가 테스트 (헤드리스 검증용, 반드시 구현)
URL에 `?selftest=1`이 붙으면 아래를 실행하고 결과를 `#hud`와 콘솔에 출력한다.
```js
async function selfTestBike() {
  const results = [];
  const startPos = bike.pos.clone(), startHeading = bike.heading;
  // 1) W 2초: heading 방향으로 전진해야 한다
  keys.KeyW = true; await simulate(2.0); keys.KeyW = false;
  const moved = bike.pos.clone().sub(startPos); moved.y = 0;
  const fwd0 = new THREE.Vector3(Math.sin(startHeading), 0, Math.cos(startHeading));
  results.push(['W moves forward', moved.length() > 2 && moved.normalize().dot(fwd0) > 0.95]);
  // 2) 카메라가 자전거 뒤에 있다
  const toBike = bike.pos.clone().sub(camera.position); toBike.y = 0; toBike.normalize();
  const fwdNow = new THREE.Vector3(Math.sin(bike.heading), 0, Math.cos(bike.heading));
  results.push(['camera behind bike', toBike.dot(fwdNow) > 0.85]);
  // 3) W + A 2초: 왼쪽으로 돌고 왼쪽으로 기운다
  const h0 = bike.heading;
  keys.KeyW = keys.KeyA = true; await simulate(2.0); keys.KeyW = keys.KeyA = false;
  results.push(['A turns left (heading increases)', bike.heading > h0 + 0.2]);
  results.push(['leans into turn', bike.lean < -0.05]);
  // 4) S로 멈춘다
  keys.KeyS = true; await simulate(3.0); keys.KeyS = false;
  results.push(['S stops', bike.speed < 0.1]);
  console.table(results);
  return results.every(r => r[1]);
}
// simulate(sec): 고정 dt(1/60)로 updateBike + updateCamera를 반복 호출하는 함수
```
**이 테스트가 전부 통과하기 전에는 2절로 넘어가지 않는다.**

---

## 2절. 라이더: 페달 IK와 천 망토 (P4-2)

### 2.1 라이더 골격 (bikeRoot의 자식, 로컬 좌표)
- 고정점: 안장 위 엉덩이(hip), 핸들 그립 두 곳(grip L/R), 크랭크 중심(crankCenter).
- 상체는 앞으로 15~25° 숙인다. 속도가 빠를수록, 오르막일수록 더 숙인다.
- 머리는 진행 방향을 보고, 코너에서는 안쪽을 살짝 본다.
- 정지(`speed === 0`)하면 상체를 세우고 한쪽 발을 땅에 딛는다.

### 2.2 2본 IK (다리, 팔 공용)
```js
const _UP = new THREE.Vector3(0, 1, 0);
// a(관절 시작) → b(관절 끝), 길이 L1, L2. bendHint = 무릎/팔꿈치가 향할 방향
function solveTwoBone(a, b, L1, L2, bendHint, outMid) {
  const ab = b.clone().sub(a);
  let d = ab.length();
  d = THREE.MathUtils.clamp(d, Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const axis = ab.normalize();
  const along = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
  const perp = bendHint.clone().addScaledVector(axis, -bendHint.dot(axis)).normalize();
  return outMid.copy(a).addScaledVector(axis, along).addScaledVector(perp, h);
}
// 캡슐 메시(Y축 방향, 원점이 중심)를 두 점 사이에 배치
function placeBetween(mesh, p, q) {
  mesh.position.copy(p).add(q).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(_UP, q.clone().sub(p).normalize());
}
```
- 페달 위치 (크랭크 반경 R = 0.17):
  - 오른쪽 `= crankCenter + (+0.11, -R·cos(a), R·sin(a))`
  - 왼쪽 `= crankCenter + (-0.11, -R·cos(a+π), R·sin(a+π))`
- 발 = 페달 + (0, 0.04, 0). 무릎 `bendHint = (0, 0.3, 1)`(앞쪽 위). 팔꿈치 `bendHint = (±1, -0.5, -0.3)`(바깥 아래).
- 다리 길이(허벅지 0.45, 정강이 0.45)는 안장 높이에서 페달 최저점까지 거리의 0.95~1.0이 되도록 맞춘다. 다리가 쭉 펴지거나 너무 구부러지면 어색하다.

### 2.3 천 망토 (CPU Verlet, 약 150개 점 — 가볍고 효과가 크다)
```js
class Cape {
  constructor(scene, mat, cols = 9, rows = 14, width = 0.6, length = 0.95) {
    this.cols = cols; this.rows = rows;
    this.rest = { w: width / (cols - 1), h: length / (rows - 1) };
    this.p = []; this.prev = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const v = new THREE.Vector3(); this.p.push(v); this.prev.push(v.clone());
    }
    this.geo = new THREE.PlaneGeometry(width, length, cols - 1, rows - 1);
    this.mesh = new THREE.Mesh(this.geo, mat);        // 재질: DoubleSide, 따뜻한 빨강, roughness 0.8, sheen 가능하면 사용
    this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    scene.add(this.mesh);                              // 월드 좌표로 직접 쓰므로 라이더의 자식이 아니다
    this.inited = false;
  }
  // anchors: 맨 윗줄을 고정할 월드 좌표 함수 (어깨 사이를 cols개로 보간)
  step(dt, anchorL, anchorR, wind, bodyCenter, bodyRadius) {
    const { cols, rows, p, prev } = this;
    if (!this.inited) {
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        p[k].lerpVectors(anchorL, anchorR, i / (cols - 1)).y -= j * this.rest.h;
        prev[k].copy(p[k]);
      }
      this.inited = true;
    }
    const SUB = 3, h = dt / SUB;
    for (let s = 0; s < SUB; s++) {
      for (let k = cols; k < p.length; k++) {           // 첫 줄(고정점)은 제외
        const v = p[k].clone().sub(prev[k]);             // 속도 * h
        const vel = v.clone().divideScalar(h);
        // 공기 저항: 바람과 점 속도의 차이만큼 힘을 받는다 → 달리면 자동으로 뒤로 날린다
        const air = wind.clone().sub(vel).multiplyScalar(0.9 + 0.4 * Math.random());
        const acc = air.add(new THREE.Vector3(0, -9.8, 0));
        prev[k].copy(p[k]);
        p[k].add(v.multiplyScalar(0.985)).addScaledVector(acc, h * h);
      }
      for (let i = 0; i < cols; i++) p[i].lerpVectors(anchorL, anchorR, i / (cols - 1)); // 고정
      for (let it = 0; it < 4; it++) {
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          if (i < cols - 1) this.#link(k, k + 1, this.rest.w, j === 0);
          if (j < rows - 1) this.#link(k, k + cols, this.rest.h, false);
        }
        // 몸통 충돌: 구 바깥으로 밀어낸다
        for (let k = cols; k < p.length; k++) {
          const d = p[k].clone().sub(bodyCenter); const len = d.length();
          if (len < bodyRadius) p[k].copy(bodyCenter).addScaledVector(d.normalize(), bodyRadius);
        }
      }
    }
    const pos = this.geo.attributes.position;
    for (let k = 0; k < p.length; k++) pos.setXYZ(k, p[k].x, p[k].y, p[k].z);
    pos.needsUpdate = true; this.geo.computeVertexNormals();
  }
  #link(a, b, rest, pinnedRow) {
    const pa = this.p[a], pb = this.p[b];
    const d = pb.clone().sub(pa); const len = d.length() || 1e-6;
    const diff = (len - rest) / len;
    if (pinnedRow) return;
    if (a < this.cols) { pb.addScaledVector(d, -diff); return; }   // a가 고정점이면 b만 이동
    pa.addScaledVector(d, diff * 0.5); pb.addScaledVector(d, -diff * 0.5);
  }
}
// 매 프레임: wind = 전역 바람(약 1~3 m/s). 자전거 속도는 점 속도로 반영되므로 따로 더하지 않는다
// anchorL/R = 라이더 양쪽 어깨 뒤쪽 점의 월드 좌표 (riderChest.localToWorld로 계산)
// bodyCenter = 등 중앙에서 약간 앞쪽, bodyRadius ≈ 0.22
```
- `PlaneGeometry`의 정점 순서(왼쪽 위부터 행 단위)와 `p[]` 인덱스가 일치해야 한다. 처음 만들 때 한 번 확인한다.
- 망토 아래쪽 가장자리를 TSL로 약간 어둡게, 금색 테두리 띠(uv.y 기반)를 넣으면 레퍼런스처럼 고급스러워 보인다.
- 같은 Verlet 클래스를 **깃발**(성 꼭대기)과 **스카프**에도 재사용한다.

### 2.4 라이더 디자인 (트랙 B: 절차적)
- 실루엣으로 승부한다: **챙 넓은 모자**(납작한 원통 + 띠), 짧은 망토 + 스카프, 조끼, 바지, 부츠, 장갑. 색은 크림색 셔츠, 남색 바지, 갈색 가죽, 빨간 망토처럼 보색을 조합한다.
- 얼굴은 뒤에서 보이므로 단순해도 된다. 머리카락 덩어리(늘린 구 몇 개) + 모자로 가린다.
- 자전거 뒤에 **짐가방 2개**(RoundedBox + 가죽 재질 + 버클), 말린 침낭(실린더)을 단다. 화면 중앙 하단에 늘 보이는 물체라 디테일 효과가 크다.
- 자전거: 클래식 시티 바이크(휘어진 핸들, 앞 헤드라이트, 펜더, 짐받이). 프레임은 청록 도장(clearcoat), 림은 금속.

---

## 3절. 트랙 A: 무료 3D 에셋 사용 (챌린지가 외부 로드를 허용하는 경우)

> 이 절의 에셋은 2026년 12월 기준으로 각 사이트의 라이선스 표기를 확인한 것이다. **다운로드 직전에 원본 페이지에서 라이선스를 다시 확인**하고, 바뀌었으면 사용하지 않는다.

### 3.0 WebGPU에서 쓸 수 있는가?
- **glTF/GLB라면 전부 쓸 수 있다.** `GLTFLoader`는 WebGPURenderer에서도 그대로 동작하고, 불러온 `MeshStandardMaterial`은 렌더러가 내부적으로 노드 머티리얼로 변환한다. 스키닝 애니메이션(`AnimationMixer`)도 동작한다.
- FBX/OBJ/Blend만 제공되는 에셋은 **Blender에서 GLB로 변환**해서 쓴다(`FBXLoader`를 런타임에 쓰지 않는다).
- 바람에 흔들리는 나무·풀처럼 TSL 효과를 넣을 에셋은 로드한 뒤 재질을 `MeshStandardNodeMaterial`로 교체한다(텍스처 맵은 그대로 복사하고 `positionNode`만 추가).
- `KHR_texture_basisu`(KTX2) 텍스처가 들어 있으면 `KTX2Loader`를 설정하고 `ktx2Loader.detectSupport(renderer)`를 호출해야 한다. 간단히 하려면 변환 단계에서 WebP로 바꾼다(3.6절).

### 3.1 라이선스 규칙 (공개 CDN에 올리기 때문에 중요)
jsDelivr로 불러오려면 모델 파일을 **공개 GitHub 저장소에 올려야** 한다. 즉 누구나 파일을 내려받을 수 있게 재배포하는 셈이다.

| 라이선스 | 사용 가능 여부 | 조건 |
|---|---|---|
| **CC0** | ✅ 가장 좋음 | 조건 없음. 출처는 예의상 기록 |
| **CC-BY** | ✅ | 작가 이름, 원본 URL, 라이선스를 페이지 안(크레딧 화면)과 저장소 README에 표기 |
| **CC-BY-SA** | ⚠️ 가능 | CC-BY 조건 + **수정한 모델도 같은 CC-BY-SA로 공개**해야 한다 |
| CGTrader/TurboSquid 등의 "Royalty Free" 무료 모델 | ❌ | 프로젝트에 넣는 것은 되지만 **원본 파일을 공개 재배포할 수 없다**. 공개 저장소와 CDN에 올리지 않는다 |
| Mixamo 캐릭터·애니메이션 | ❌ | 원본 파일 재배포 불가 |
| 라이선스 표기가 없는 itch.io/포럼 에셋 | ❌ | 쓰지 않는다 |

### 3.2 라이더 + 자전거 후보 (검토 결과)

| 순위 | 에셋 | 라이선스 | 검토 의견 |
|---|---|---|---|
| **1** | **Jo on bike (rigged, animated)** — Sketchfab<br>https://sketchfab.com/3d-models/jo-on-bike-rigged-animated-36ee5344e81149858a664cde9f98e835 | CC-BY 4.0 | **캐릭터와 자전거가 한 세트로 리깅된 모델.** 박물관 협력 모바일 게임 *Jo's Memory*용이라 실시간 사용을 전제로 만들어졌다. 48.3k 삼각형, 다운로드 가능. 애니메이션 목록은 페이지에 없으므로 받은 뒤 Blender에서 확인한다. 크레딧: NEEEU Spaces GmbH, © LWL/NEEEU. 의상이 현대풍이라 판타지 분위기와는 거리가 있다. 모자·망토(2.3절 Verlet)를 덧붙여 보완한다. **가장 먼저 시험해 볼 후보** |
| **2** | **Quaternius Universal Base Characters**<br>https://quaternius.com/packs/universalbasecharacters.html | CC0 | 휴머노이드 리그, 평균 13k 삼각형, glTF 제공. 남녀 3가지 체형, 헤어 20종. **판타지 의상 팩(Modular Character Outfits - Fantasy, CC0, 같은 캐릭터와 호환)**과 조합하면 판타지 섬 분위기에 가장 잘 맞는다: https://quaternius.com/packs/modularcharacteroutfitsfantasy.html |
| 2-보조 | Quaternius Universal Animation Library (1, 2)<br>https://quaternius.itch.io/universal-animation-library | CC0 | 같은 리그용 애니메이션 120개 이상. sitting 계열 포즈를 자전거 위 기본 자세로 쓰고, 다리는 2.2절 IK로 덮어쓴다 |
| 3 | KayKit Adventurers<br>https://kaylousberg.itch.io/kaykit-adventurers | CC0 | 리깅·애니메이션 포함, glTF 제공. 귀여운 스타일이라 사실적 목표와는 맞지 않는다. 최후의 대안 |

| 순위 | 자전거 단독 에셋 | 라이선스 | 검토 의견 |
|---|---|---|---|
| **1** | **Carbon Frame Bike** (Khronos 샘플 모델)<br>https://sketchfab.com/3d-models/carbon-frame-bike-398999b3360b4e6997a9aae253d6acbd | CC-BY-SA 4.0 | 실제 산악자전거의 디지털 트윈. glTF 샘플 모델로 공개되어 있어 **glTF 품질이 검증됨.** 실시간용 버전과 애니메이션 포함. 115k 삼각형이라 decimate 필요. 현대 산악자전거라 판타지 섬과는 스타일 차이가 있다. 크레딧: Robert Schweier and prefrontal cortex |
| 2 | Ultra Low Poly Bicycles (set of 3)<br>https://sketchfab.com/3d-models/ultra-low-poly-bicycles-set-of-3-fca3293dcac3417ebce7625f5261275c | CC-BY | 3.1k 삼각형, 미니멀 스타일. 가볍지만 사실감은 낮다 |
| 3 | Bicycle by Clint Bellanger (OpenGameArt)<br>https://opengameart.org/node/14232 | CC-BY 3.0 | 리깅과 **페달링 애니메이션 포함.** 820 삼각형 툰 스타일. 페달 연동 구조를 참고하기 좋다 |
| 4 | Quaternius LowPoly Public Transport<br>https://opengameart.org/node/83020 | CC0 | 자전거 포함(태그 기준). FBX/OBJ/Blend → GLB 변환 필요. 로우폴리 |
| 소품 전용 | Wooden bicycle (Virtual Museums of Małopolska)<br>https://sketchfab.com/3d-models/wooden-bicycle-3d7fc7394cde43298de89a28c0afbaff | CC0 | 실제 나무 자전거를 3D 스캔한 것으로 판타지 마을에 잘 어울린다. 하지만 **36만 삼각형 스캔이라 바퀴가 분리되지 않아 탈 수 없다.** 마을에 세워둔 소품으로만, 크게 decimate해서 쓴다 |

**결론(권장 조합):**
- **A안 (가장 빠름):** "Jo on bike"를 받아 리그와 애니메이션을 확인한다. 쓸 만하면 그대로 쓰고, 모자·망토·짐가방만 추가한다.
- **B안 (판타지 분위기 우선):** Quaternius 캐릭터 + 판타지 의상 + 자전거(Carbon Frame Bike 또는 기존 절차적 자전거를 다듬은 것) + 2.2절 IK.
- 어떤 안이든 **바퀴, 포크, 크랭크가 분리된 노드인지 Blender에서 먼저 확인**한다. 분리되어 있지 않으면 Blender에서 분리하고 각 피벗을 회전축에 맞춘 뒤 내보낸다.

### 3.3 환경 (나무, 풀, 꽃, 바위, 건물)

| 에셋 | 라이선스 | 내용과 용도 |
|---|---|---|
| **Quaternius Stylized Nature MegaKit**<br>https://quaternius.com/packs/stylizednaturemegakit.html | CC0 | **레퍼런스 분위기에 가장 가까운 팩.** 나무 40종, 식물·꽃 35종, 바위 27종, 풀, 덤불 등 110개 이상. 지브리 풍의 따뜻한 반실사 스타일. glTF 제공. **나무, 꽃, 바위는 이 팩을 기본으로 한다** |
| KayKit Forest Nature Pack<br>https://kaylousberg.itch.io/kaykit-forest | CC0 | 무료 등급에 나무, 바위, 덤불, 풀 100개 이상. 보조용 |
| Poly Haven Models<br>https://polyhaven.com/models | CC0 | 사진 스캔 기반 실사 바위, 식물, 통나무, 소품. 예: Boulder 01은 124k 삼각형이라 decimate가 필수다. **스타일 팩(Quaternius)과 한 화면에 섞지 않는다**(실사와 스타일화가 섞이면 어색하다). 원경의 큰 바위·절벽에만 제한적으로 쓰는 것을 검토 |
| Poly Haven Textures / HDRIs<br>https://polyhaven.com/textures · https://polyhaven.com/hdris | CC0 | 흙길, 자갈, 돌벽 텍스처와 하늘 HDRI. 1K로 받아서 사용 |
| Quaternius 중세·판타지 건물 팩 | CC0 | quaternius.com에서 "Medieval", "Fantasy", "Village", "Castle" 키워드로 검색해 성, 풍차, 농가에 쓸 수 있는 팩을 찾는다(웹 검색으로 최신 목록 확인) |
| Kenney<br>https://kenney.nl/assets | CC0 | 울타리, 표지판, 상자 등 소품. 매우 로우폴리라 근경에는 맞지 않을 수 있다 |
| glTF Sample Assets<br>https://github.khronos.org/glTF-Assets/ | 에셋마다 다름 | 로더와 재질 테스트용. 각 에셋의 라이선스를 개별 확인 |

### 3.4 동물 (오리, 새, 용)

| 에셋 | 라이선스 | 내용과 용도 |
|---|---|---|
| **three.js 예제 새 모델** (Stork, Flamingo, Parrot)<br>https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf | three.js 저장소(MIT) | 날갯짓 애니메이션이 들어 있는 작은 GLB(약 100KB 미만). **직접 호스팅할 필요 없이** jsDelivr로 바로 불러올 수 있다: `https://cdn.jsdelivr.net/gh/mrdoob/three.js@r<버전>/examples/models/gltf/Stork.glb`. 하늘의 새 떼에 바로 쓸 수 있다 |
| Quaternius Animal Pack Vol.2<br>https://opengameart.org/node/78596 | CC0 | 늑대, **독수리**, 개, 고양이, 피라냐(애니메이션 포함). 독수리는 성 주변 맹금류로 쓴다 |
| Quaternius LowPoly Animated Animals (농장)<br>https://quaternius.itch.io/lowpoly-animated-animals | CC0 | 소, 말, 라마, 돼지, 양 등. 걷기·뛰기·대기 애니메이션 포함. 마을 목초지용 |
| Quaternius LowPoly Animated Monsters<br>https://quaternius.itch.io/lowpoly-animated-monsters | CC0 | **용 포함**, 비행 애니메이션 있음. 로우폴리라 원경용 |
| Cethiel's Dragon 3D<br>https://opengameart.org/content/cethiels-dragon-3d | CC0 | 리깅·애니메이션된 손그림 텍스처 용. 판타지 분위기에 어울린다. 비행 애니메이션 유무를 확인한다 |
| Quaternius Ultimate Monsters Pack<br>https://sketchfab.com/3d-models/ultimate-monsters-pack-fd72e114d119488da71fe3a16f216c4f | 페이지에서 확인 | 몬스터 모음. 라이선스를 확인한 뒤 용·비행 생물 후보로 검토 |
| 오리 | — | 검증된 CC0 오리 모델을 아직 찾지 못했다. **Poly Pizza(https://poly.pizza)에서 "duck"을 검색하고 CC0 필터**를 건다. 없으면 기본 가이드 10절의 절차적 오리를 쓴다. ⚠️ Khronos 샘플의 고무 오리(Duck.gltf)는 CC 라이선스가 아니므로 쓰지 않는다 |

**용에 대한 현실적 판단:** 레퍼런스처럼 크고 사실적인 비행 용을 무료 CC0로 구하기는 어렵다. Quaternius나 Cethiel 용은 스타일이 단순하다. 그래서 **6.2절의 절차적 용(척추 Tube + 뼈 있는 날개막)을 본편으로 하고**, 에셋 용은 원경용이나 비교 기준으로 쓴다.

### 3.5 스타일 통일 원칙
- **한 화면에는 한 가지 스타일만** 쓴다. 이 프로젝트의 기준 스타일은 **"따뜻한 반실사(Quaternius Stylized Nature 수준)"**로 정한다.
- 사진 스캔 에셋(Poly Haven)은 텍스처와 원경에만 쓰고, 로우폴리 플랫 셰이딩 에셋은 쓰지 않는다.
- 에셋마다 색감이 다르면 로드 후 재질 색에 공통 색보정(채도와 색온도)을 곱해서 맞춘다.

### 3.6 에셋 파이프라인
1. **다운로드 → Blender에서 확인**: 단위(1 = 1m), 앞쪽 방향(+Z로 맞추거나 1.2절 래퍼에서 보정), 원점 위치(바닥 중앙), 움직이는 부품 분리 여부.
2. **GLB로 내보내기** (애니메이션 포함 여부 체크).
3. **최적화** (Node.js가 있는 WSL에서):
   ```bash
   npx @gltf-transform/cli optimize in.glb out.glb \
     --compress meshopt --texture-compress webp --texture-size 1024
   # 삼각형이 많은 스캔 모델은 simplify 비율을 추가로 지정 (gltf-transform 문서 확인)
   ```
4. **공개 GitHub 저장소**의 `assets/`에 올리고, `CREDITS.md`(에셋 이름, 작가, 원본 URL, 라이선스)를 같이 커밋한다. 릴리스 태그(예: `v1.0.0`)를 만든다.
5. **jsDelivr URL**: `https://cdn.jsdelivr.net/gh/<user>/<repo>@v1.0.0/assets/<file>.glb` (태그를 고정해야 캐시 문제가 없다).
6. **예산**: 전체 에셋 15MB 이하, 화면에 보이는 삼각형 150만 개 이하. 나무·꽃·바위는 반드시 `InstancedMesh`로(GLB의 지오메트리와 재질을 꺼내 인스턴싱).

### 3.7 로딩 코드
```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const ASSET_BASE = 'https://cdn.jsdelivr.net/gh/<user>/<repo>@v1.0.0/assets/';
const THREE_MODELS = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r<버전>/examples/models/gltf/';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// 실패하면 절차적 모델로 폴백한다. 에셋 하나가 실패해도 게임은 계속 돌아가야 한다
async function loadOr(url, fallback) {
  try {
    const gltf = await loader.loadAsync(url);
    gltf.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return gltf;
  } catch (e) {
    console.warn('[asset] fallback:', url, e?.message);
    return { scene: fallback(), animations: [] };
  }
}

// 로딩 화면 진행률에 반영하며 병렬 로드
const [riderG, storkG] = await Promise.all([
  loadOr(ASSET_BASE + 'rider_bike.glb', makeProceduralRiderAndBike),
  loadOr(THREE_MODELS + 'Stork.glb', makeProceduralDuck),
]);

// 스키닝된 모델을 여러 개 쓸 때는 clone()이 아니라 SkeletonUtils.clone()
const bird = SkeletonUtils.clone(storkG.scene);
const mixer = new THREE.AnimationMixer(bird);
if (storkG.animations[0]) mixer.clipAction(storkG.animations[0]).setDuration(0.9 + Math.random() * 0.4).play();
```
- 스키닝 애니메이션 모델은 인스턴싱이 어렵다. 새가 수십 마리 이상이면 GLB 새는 근처 10~20마리만 쓰고, 나머지 원거리 무리는 절차적 인스턴스 새(TSL 날갯짓)로 채운다.
- 크레딧 화면(일시정지 메뉴 안)에 모든 CC-BY/CC-BY-SA 에셋의 작가와 라이선스를 표시한다.

---

## 4절. 땅, 길, 식생 — "빈 땅"을 없애기 (P4-3)

### 4.1 알베도 바로잡기 (땅이 하얀 원인)
- 실제 자연물의 반사율은 생각보다 어둡다. 선형 색 공간 기준 대략: 잔디 0.08~0.18, 흙길 0.15~0.30, 마른 풀 0.25~0.35, 돌 0.20~0.40, 눈만 0.8 이상.
- 지금 땅은 0.6~0.9 수준이고 하늘을 반사해 푸르스름하다. 땅 재질은 `roughness` 0.9~1.0, `metalness` 0으로 하고, 디테일 텍스처를 **곱할 때 평균이 1.0 근처**가 되게 정규화한다(지금은 밝은 값만 곱하고 있다).
- 노출을 먼저 맞춘다: `toneMappingExposure` 0.9~1.1, HemisphereLight는 0.2 이하(환경광과 중복).

### 4.2 길 (게임 느낌의 핵심)
- 섬을 한 바퀴 돌다가 성으로 올라가는 **닫힌 `CatmullRomCurve3` 경로**(제어점 12~20개, 완만한 곡선)를 만든다.
- **길 마스크 텍스처** 하나를 만든다: 섬 전체를 덮는 1024×1024 `DataTexture`에 "길 중심선까지의 거리"를 미리 계산해 굽는다. JS 쪽 `roadMask(x, z)`와 TSL 지형 재질이 **같은 데이터**를 쓴다.
  - `getHeight()`: 길 근처는 길 중심선의 부드러운 높이로 평탄화한다
  - 지형 재질: 길 영역은 흙색, **바퀴 자국 2줄**(중심에서 ±0.45m에 어둡고 매끈한 띠), 작은 자갈 노이즈, 가장자리는 풀과 노이즈 섞인 경계
  - 잔디와 꽃: 길 위는 제외하고, **길 가장자리 1~3m에 가장 빽빽하게** 배치한다
- 길을 따라 나무 울타리(기둥은 인스턴싱, 가로대는 merge), 이정표, 돌담을 군데군데 둔다.

### 4.3 잔디와 꽃 (InstancedMesh, 각각 1~2 draw call)
- 잔디: 기본 가이드 6절. **카메라 주변 60m는 빽빽하게**(청크 단위로 플레이어를 따라 재배치), 그 너머는 지형 색이 대신한다.
- 꽃: 3~4종(빨간 양귀비, 흰 데이지, 노란 꽃, 보라 루핀). 줄기는 얇은 카드, 꽃잎은 TSL로 알파를 그린 카드나 작은 원판. **노이즈 마스크로 군집**시킨다(균일하게 흩뿌리면 가짜처럼 보인다).
- 들판: 섬의 넓은 평지 몇 곳을 **밀밭 또는 라벤더밭**으로 만든다(같은 인스턴싱 기법, 줄 맞춰 심은 패턴). 바람이 불면 파도처럼 일렁이게(TSL에서 월드 x 방향으로 진행하는 사인파).
- 전경 효과: 길가 바로 옆에 **키 큰 풀과 큰 꽃**을 둔다. 카메라 가까이를 스쳐 지나가며 속도감과 깊이감이 크게 생긴다.

### 4.4 나무
- 덤불 같은 덩어리 대신 **줄기와 가지가 보이는 나무**를 만든다(기본 가이드 7절). 레퍼런스처럼 활엽수 + 사이프러스(가늘고 긴 침엽수)를 섞으면 유럽 시골 느낌이 난다.
- 수관은 잎 카드 수백 장을 가지 끝에 붙이고, 색을 안쪽은 어둡게, 바깥쪽 위는 밝게(가짜 AO + 하늘빛).

---

## 5절. 장면 구성 — 층과 랜드마크 (P4-4)

1. **원경 산맥**: 섬 바깥 바다 건너(반경 1.5~3km)에 큰 산맥 링 메시. 높이에 따라 눈, 경사에 따라 바위. 안개와 **대기 원근**(멀수록 푸르고 흐리게, 대비가 낮게)을 강하게 적용한다. 이것만으로 스케일감이 크게 달라진다.
2. **랜드마크 성**: 섬의 가장 높은 절벽 위. 바다 쪽 절벽면에 **폭포**(아래로 흐르는 UV 스크롤 + 흰 노이즈 줄무늬의 반투명 리본 메시, 아래쪽에 물안개 스프라이트). 길 어디서든 보이도록 배치하고, 시작 지점에서 길 끝에 성이 보이게 시작 heading을 잡는다.
3. **중경 소품**: 풍차 2~3개(날개가 천천히 회전), 붉은 기와 농가, 돌다리, 우물, 건초더미. 전부 merge/인스턴싱.
4. **연못이나 호수**: 길 옆에 하나. 물 위에 **오리 가족**이 떠다닌다(6절). 물가에 갈대, 수련.
5. **하늘**: 입체적인 적운. 지금 쓰는 스프라이트 구름을 개선한다: 위쪽은 햇빛을 받아 밝게, 아래쪽은 회색, 태양 쪽 가장자리는 밝게 빛나게(실버 라이닝). 텍스처 블롭 여러 장을 겹쳐 하나의 큰 구름을 만든다.
6. **구도 테스트**: 테스트 카메라 0/1/2의 스크린샷에서 화면 아래쪽 1/3에 빈 땅이 30% 이상 보이면 실패로 본다.

---

## 6절. 생명체 (P4-5)

### 6.1 오리
- **물 위 오리**: 연못에 5~8마리, 어미 뒤를 새끼가 일렬로 따라간다(앞 오리의 지난 위치를 추적). 머리를 까딱거리고, 지나간 자리에 동심원 물결(TSL 링 텍스처)을 남긴다. 플레이어가 가까이 오면 물 위로 도망간다.
- **나는 오리 떼**: 기본 가이드 10절. V자 대형, 인스턴싱 1 draw call, TSL 날갯짓.

### 6.2 용 (판타지 세계의 주인공급 생명체)
- 크기 12~20m, 성 주변을 큰 궤도로 선회한다. 가끔 플레이어 머리 위로 낮게 지나가는 이벤트를 넣는다(그림자가 땅을 지나가게).
- 형태(절차적):
  - 몸통과 목, 꼬리는 **척추 곡선을 따라 굵기가 변하는 `TubeGeometry`** 하나로 만든다(머리 쪽은 가늘게, 가슴은 굵게, 꼬리 끝은 뾰족하게). 비행 중 척추 곡선 자체를 사인파로 출렁이게 한다.
  - 머리는 늘린 구 + 주둥이 원뿔 + 뿔 2개.
  - 날개: 팔 뼈(위팔, 아래팔), **손가락 뼈 4개**를 얇은 Tube로 만들고, 뼈 끝점과 몸통 옆을 잇는 **날개막 삼각형 메시**를 매 프레임 갱신한다(점 수십 개라 CPU로 충분하다).
  - 재질: 등은 주황·적갈색, 배는 크림색(TSL로 `normalLocal.y` 기반 블렌딩), 비늘 패턴(worley 노이즈를 노멀에도 적용). 날개막은 역광 투과(기본 가이드 10절).
- 날갯짓 주기: **내리치기는 빠르게(주기의 40%), 올리기는 느리게(60%)**. 내리칠 때 몸이 살짝 위로 뜬다. 날갯짓 2~3번 후 길게 활공하고, 선회할 때는 기울인다(bank).
- 원경에 작은 용 1~2마리를 더 둔다(LOD를 단순하게).

### 6.3 기타
- 나비 몇 마리가 꽃밭 위를 날게 한다(인스턴싱, 날개 2장 펄럭임).
- 바람에 날리는 나뭇잎 파티클은 유지하되, 잎 모양과 색 변이를 넣는다.

---

## 7절. 빛, 색보정, 포스트프로세싱 (P4-6)

- 태양: 고도 25~35°, 따뜻한 색(약 5000K, `0xfff0d6`). 그림자는 **플레이어 주변 ±60m만 고해상도**(그림자 카메라를 플레이어를 따라 이동하되 텍셀 단위로 스냅해서 반짝임 방지) 또는 `CSMShadowNode`.
- 하늘색: 천정은 진한 파랑, 지평선은 연한 하늘색. 안개 색 = 지평선 색.
- 포스트 순서: `pass(scene, camera)` → AO(GTAO) → Bloom(threshold 높게, strength 0.2~0.4) → 색보정(채도 +10%, 약간 따뜻하게, 대비 살짝 높게) → SMAA/FXAA → 비네팅 약하게.
- WebGL2 폴백이나 저사양에서는 AO를 끄는 품질 프리셋 LOW를 자동 적용한다.

---

## 8절. 게임 UI (P4-7) — "게임 같은 느낌"에 큰 영향

모든 UI는 HTML/CSS 오버레이로 만든다(캔버스 위에 `position:fixed`).
- **좌상단 로고**: 이 세계만의 이름과 지역명(예: 가상의 섬 이름). 아이콘은 SVG로 직접 그린다.
- **우상단 버튼 3개**: 사운드 on/off, 카메라 전환(V), 일시정지(Esc/P). 원형 반투명 유리 버튼(`backdrop-filter: blur`).
- **좌하단 속도계**: SVG 원호 게이지 + 큰 숫자 km/h + 주행 거리 km. 속도 변화는 부드럽게 보간해서 표시한다.
- **우하단 미니맵**: 원형 캔버스. 섬 지형(높이 색)과 길, 물, 성 아이콘을 **시작할 때 한 번 그려** 캐싱하고, 매 프레임 플레이어 화살표만 회전해서 그린다. 미니맵은 플레이어 방향 기준으로 회전시킨다.
- **하단 중앙 키 안내**: 키캡 모양(`W Pedal · A D Steer · S Brake · Space Cruise · V Cinema`).
- **시작 화면**: 공전 카메라 + 로고 + "클릭해서 출발". 클릭하면 페이드되며 추적 카메라로 전환한다. 오디오는 이 클릭 이후에 시작한다(브라우저 자동재생 정책).
- **사운드(선택, 외부 파일 없이 WebAudio로)**: 바람(필터를 건 노이즈, 속도에 비례), 자갈길 타이어 소리(고역 노이즈, 길 위에서만), 새 소리(짧은 사인 처프). 볼륨은 작게.

---

## 9절. 작업 순서와 합격 기준

| 단계 | 내용 | 합격 기준 |
|---|---|---|
| **P4-0** | draw call 감사와 정리 | drawCalls < 300, FPS 전후 수치 보고 |
| **P4-1** | 자전거 물리와 추적 카메라, 모델 방향 보정, 떠 있는 오브젝트 제거 | `?selftest=1` 5개 항목 전부 통과 |
| **P4-A** (트랙 A만) | 3.2절 후보 다운로드·Blender 검사·GLB 최적화·저장소 업로드, `loadOr()` 폴백 로딩 | 에셋 URL을 일부러 틀리게 해도 절차적 모델로 게임이 정상 동작, CREDITS.md 작성 |
| **P4-2** | 라이더 IK, 망토 Verlet, 짐가방 | 페달과 발이 붙어 있음, 망토가 속도에 따라 뒤로 날림(스크린샷 2장: 정지/주행) |
| **P4-3** | 알베도 수정, 길과 길 마스크, 잔디·꽃·들판, 나무 교체 | 테스트 카메라에서 화면 하단 1/3에 빈 땅 30% 미만 |
| **P4-4** | 원경 산맥, 절벽 위 성과 폭포, 풍차·농가, 연못, 구름 | 시작 지점 화면에 길 → 성이 한눈에 보임 |
| **P4-5** | 오리(물 위, 하늘), 용, 나비 | 시작 지점 10초 안에 생명체 3종 이상이 화면에 보임 |
| **P4-6** | 그림자 추적, 포스트, 색보정 | 그림자 경계가 깨지지 않음, 콘솔 경고 0 |
| **P4-7** | UI 전체와 시작 화면, 사운드 | 레퍼런스 UI 구성 요소 8개가 모두 있음 |

### VLM 평가 방법 바꾸기
- 매 단계마다 **고정된 3개 카메라**(추적 시점 정지 / 추적 시점 주행 중 / 시네마 원경)로 스크린샷을 찍는다.
- 레퍼런스 이미지와 나란히 놓고 항목별로 1~10점을 매긴다: ① 조작·카메라 구도 ② 땅과 식생 밀도 ③ 원경과 층 ④ 랜드마크 ⑤ 생명체 ⑥ 캐릭터와 자전거 ⑦ 빛과 색 ⑧ UI.
- 총점보다 **가장 낮은 항목부터** 고친다.

---

## 10절. 이번 단계에서 하지 말 것
- 조작 테스트(1.5절)가 통과하기 전에 비주얼 작업 시작
- 돌 블록, 꽃, 풀, 스포크를 개별 `Mesh`로 생성
- WASD를 월드 축 이동으로 처리
- 자전거 모델 자체를 회전시켜 방향 맞추기(래퍼 그룹에서 보정할 것)
- 레퍼런스 게임의 이름, 로고, 고유 구성(해바라기 계곡, 공중 섬)을 그대로 복제
- 땅 재질에 밝은 텍스처를 곱해서 하얗게 만들기
- 보고에 일본어나 중국어 섞기
